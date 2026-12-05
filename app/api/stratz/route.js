// Прокси к STRATZ GraphQL API (перенесено из legacy/api/stratz.js).
import { guard, json } from '@/lib/guard';

const q = (withPos) => `
query GaMatch($id: Long!) {
  match(id: $id) {
    id
    players {
      steamAccountId
      heroId
      isRadiant
      ${withPos ? 'position' : ''}
      role
      lane
      imp
      award
    }
  }
}`;
const QUERY_FULL = q(true), QUERY_SAFE = q(false);

// Позиция из роли и линии — на случай, если поля position нет в схеме
function posFromRoleLane(role, lane) {
    const r = String(role || '').toUpperCase(), l = String(lane || '').toUpperCase();
    if (r.indexOf('HARD') !== -1) return 5;
    if (r.indexOf('SUPPORT') !== -1) return 4;
    if (r.indexOf('CORE') !== -1) {
        if (l.indexOf('SAFE') !== -1) return 1;
        if (l.indexOf('MID') !== -1) return 2;
        if (l.indexOf('OFF') !== -1) return 3;
    }
    return null;
}

function posNum(v) {
    // STRATZ: POSITION_1 … POSITION_5 (иногда приходит просто число)
    if (typeof v === 'number' && v >= 1 && v <= 5) return v;
    const m = /(\d)/.exec(String(v || ''));
    const n = m ? parseInt(m[1], 10) : 0;
    return n >= 1 && n <= 5 ? n : null;
}

const URL_ = 'https://api.stratz.com/graphql';
const H_API = (t) => ({ 'Authorization': `Bearer ${t}`, 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'STRATZ_API' });
const H_BROWSER = (t) => ({ ...H_API(t), 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Origin': 'https://stratz.com', 'Referer': 'https://stratz.com/' });

// Один запрос с таймаутом. 403 от Cloudflare → одна повторная попытка с «браузерными» заголовками.
async function gql(token, query, variables) {
    let last = null;
    for (const mk of [H_API, H_BROWSER]) {
        const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 7000);
        try {
            const r = await fetch(URL_, { method: 'POST', signal: ctrl.signal, headers: mk(token), body: JSON.stringify({ query, variables }) });
            let body = null, raw = ''; try { raw = await r.text(); body = JSON.parse(raw); } catch (e) { /* не JSON */ }
            last = { status: r.status, ok: r.ok, body, raw: raw.slice(0, 300) };
            if (r.status !== 403) return last;
        } finally { clearTimeout(timer); }
    }
    return last;
}

async function main(query) {

    const TOKEN = process.env.STRATZ_TOKEN;
    if (!TOKEN) return json({ error: 'STRATZ_TOKEN не настроен в Vercel Environment Variables (после добавления нужен Redeploy)' }, 500);

    // Диагностика: откройте в браузере  https://ВАШ-САЙТ/api/stratz?check=1
    if (query.get('check')) {
        try {
            const r = await gql(TOKEN, '{ __typename }', {});
            const e = r.body && r.body.errors && r.body.errors[0] && r.body.errors[0].message;
            return json({ tokenSet: true, stratzHttp: r.status, ok: r.ok && !e, error: e || (r.ok ? null : 'HTTP ' + r.status), cloudflare: /cloudflare|just a moment|attention required/i.test(r.raw || ''), answer: String(r.raw || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) });
        } catch (err) { return json({ tokenSet: true, ok: false, error: err.name === 'AbortError' ? 'таймаут' : err.message }); }
    }

    const matchId = String(query.get('matchId') || '').trim();
    if (!/^\d{6,12}$/.test(matchId)) return json({ error: 'Недопустимый matchId' }, 400);

    try {
        let r = await gql(TOKEN, QUERY_FULL, { id: Number(matchId) });
        const msg = (r.body && r.body.errors && r.body.errors[0] && String(r.body.errors[0].message)) || '';
        if (msg && /position|Cannot query field/i.test(msg)) r = await gql(TOKEN, QUERY_SAFE, { id: Number(matchId) });   // поля position нет — берём роль+линию

        if (!r.body) return json({ error: 'STRATZ вернул HTTP ' + r.status + (r.status === 403 ? (/cloudflare|just a moment|attention required/i.test(r.raw || '') ? ' (Cloudflare блокирует серверы Vercel — токен не при чём)' : ' (STRATZ отклонил токен: ' + String(r.raw || '').replace(/<[^>]*>/g, ' ').trim().slice(0, 80) + ')') : '') }, r.status === 429 ? 429 : 502);
        if (r.status === 401) return json({ error: 'STRATZ: токен не принят (HTTP 401)' }, 502);
        if (r.body.errors && r.body.errors.length) {
            console.error('STRATZ errors:', JSON.stringify(r.body.errors).slice(0, 500));
            return json({ error: 'STRATZ GraphQL: ' + String(r.body.errors[0].message || 'ошибка').slice(0, 200) }, 502);
        }
        if (!r.ok) return json({ error: 'STRATZ вернул HTTP ' + r.status }, r.status === 429 ? 429 : 502);
        const m = r.body.data && r.body.data.match;
        if (!m || !Array.isArray(m.players)) return json({ error: 'Матч не найден в STRATZ (возможно, ещё не обработан)' }, 404);

        const players = m.players.map(p => ({
            steamAccountId: p.steamAccountId != null ? Number(p.steamAccountId) : null,
            heroId: p.heroId != null ? Number(p.heroId) : null,
            pos: posNum(p.position) || posFromRoleLane(p.role, p.lane),
            role: p.role || null,
            lane: p.lane || null,
            imp: typeof p.imp === 'number' ? p.imp : null,
            award: p.award || null
        }));
        return json({ matchId: m.id, players }, 200, { 'Cache-Control': 's-maxage=600, stale-while-revalidate=3600' });
    } catch (err) {
        return json({ error: err.name === 'AbortError' ? 'STRATZ не ответил за 7 секунд' : err.message }, 504);
    }
}


// Любая неожиданная ошибка возвращается как понятный JSON, а не как «пустой» HTTP 500
export async function GET(req) {
    // проверку запроса делаем до try: обращение к заголовкам Next.js использует при сборке как служебный сигнал
    const blocked = guard(req, 'stratz', 30);
    if (blocked) return blocked;
    const query = req.nextUrl.searchParams;
    try {
        return await main(query);
    } catch (err) {
        console.error('STRATZ handler crash:', (err && err.stack) || err);
        return json({ error: 'Ошибка функции: ' + String((err && err.message) || err).slice(0, 200) }, 500);
    }
}
