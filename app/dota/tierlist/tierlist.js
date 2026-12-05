"use client";

import { useEffect, useMemo, useState } from "react";
import { DOTA_API, heroImg, heroPosition, loadHeroes, loadLaneRoles } from "@/lib/dota";

const RANKS = [
  { num: 1, name: "Рекрут", color: "#6b6b6b" }, { num: 2, name: "Страж", color: "#4a9d4a" }, { num: 3, name: "Рыцарь", color: "#b8860b" },
  { num: 4, name: "Герой", color: "#b0b0b0" }, { num: 5, name: "Легенда", color: "#4a90d9" }, { num: 6, name: "Властелин", color: "#8b5cf6" },
  { num: 7, name: "Божество", color: "#06b6d4" }, { num: 8, name: "Титан", color: "#ef4444" },
];
const POSITIONS = [{ id: "all", name: "Все" }, { id: 1, name: "Керри" }, { id: 2, name: "Мид" }, { id: 3, name: "Оффлейн" }, { id: 4, name: "Саппорт" }, { id: 5, name: "Хард-саппорт" }];
const TIERS = [["S", "Мета", "from-[#ff3d81] to-[#8b5cf6]"], ["A", "Сильные", "from-[#8b5cf6] to-[#3d7bff]"], ["B", "По ситуации", "from-[#3d7bff] to-[#2b6cb0]"], ["C", "Слабые", "from-[#475569] to-[#334155]"], ["D", "Лучше не брать", "from-[#334155] to-[#1e293b]"]];

// Делит героев на тиры по винрейту: S 15% · A 20% · B 25% · C 25% · D остальные
function splitTiers(list) {
  const hw = list.slice().sort((a, b) => b.winRate - a.winRate), t = hw.length;
  const s = Math.ceil(t * 0.15), a = Math.ceil(t * 0.2), b = Math.ceil(t * 0.25), c = Math.ceil(t * 0.25);
  return [hw.slice(0, s), hw.slice(s, s + a), hw.slice(s + a, s + a + b), hw.slice(s + a + b, s + a + b + c), hw.slice(s + a + b + c)];
}

/** Самый мелкий порог числа игр, при котором героев набирается хотя бы min. */
function withEnoughGames(list, steps, min) {
  for (const th of steps) { const hw = list.filter((h) => h.picks >= th); if (hw.length >= min) return { hw, th }; }
  const th = steps[steps.length - 1];
  return { hw: list.filter((h) => h.picks >= th), th };
}

function sqlProStats(since) {
  return "SELECT pb.hero_id, COUNT(*) FILTER (WHERE pb.is_pick) AS picks, COUNT(*) FILTER (WHERE NOT pb.is_pick) AS bans, " +
    "COUNT(*) FILTER (WHERE pb.is_pick AND ((pb.team = 0) = m.radiant_win)) AS wins, " +
    "(SELECT COUNT(DISTINCT p2.match_id) FROM picks_bans p2 JOIN matches m2 ON m2.match_id = p2.match_id WHERE m2.start_time >= " + since + " AND m2.leagueid > 0) AS total " +
    "FROM picks_bans pb JOIN matches m ON m.match_id = pb.match_id WHERE m.start_time >= " + since + " AND m.leagueid > 0 GROUP BY pb.hero_id";
}

/** Пики/баны про-матчей актуального патча (запасной вариант — общая сводка OpenDota). Кэш 30 минут. */
async function fetchProStats(heroes) {
  try { const c = JSON.parse(sessionStorage.getItem("ga_pro_stats") || "null"); if (c && Date.now() - c.t < 30 * 60e3) return c.v; } catch {}
  let out = null;
  try {
    const pr = await fetch(DOTA_API + "constants/patch");
    const patches = (pr.ok ? await pr.json() : []).filter((p) => p?.date).sort((a, b) => new Date(a.date) - new Date(b.date));
    const cur = patches.at(-1), prev = patches.at(-2);
    const tryFrom = cur ? [{ p: cur, label: "патч " + cur.name }, ...(prev ? [{ p: prev, label: `патчи ${prev.name}–${cur.name}` }] : [])] : [];
    for (let i = 0; i < tryFrom.length && !out; i++) {
      const since = Math.floor(new Date(tryFrom[i].p.date).getTime() / 1000);
      const r = await fetch(DOTA_API + "explorer?sql=" + encodeURIComponent(sqlProStats(since)));
      if (!r.ok) continue;
      const rows = (await r.json())?.rows || [];
      const total = rows.length ? parseInt(rows[0].total) || 0 : 0;
      if (rows.length && total >= (i === 0 ? 15 : 1)) {
        out = { source: "patch", label: tryFrom[i].label, since, total, thin: i > 0 || total < 40,
          heroes: rows.map((x) => ({ id: parseInt(x.hero_id), picks: parseInt(x.picks) || 0, bans: parseInt(x.bans) || 0, wins: parseInt(x.wins) || 0 })) };
      }
    }
  } catch (e) { console.warn("pro stats (patch):", e); }
  if (!out && heroes) {
    const hs = heroes.map((h) => ({ id: parseInt(h.id), picks: h.pro_pick || 0, bans: h.pro_ban || 0, wins: h.pro_win || 0 }));
    const totalPicks = hs.reduce((s, h) => s + h.picks, 0);
    if (totalPicks > 0) out = { source: "heroStats", label: "сводка OpenDota", total: Math.round(totalPicks / 10), heroes: hs, thin: false };
  }
  if (out) try { sessionStorage.setItem("ga_pro_stats", JSON.stringify({ t: Date.now(), v: out })); } catch {}
  return out;
}

function HeroCard({ h, tip, dim }) {
  return (
    <li className={`group relative w-[72px] ${dim ? "opacity-50 hover:opacity-100" : ""}`} title={`${h.name} · ${tip}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={h.icon} alt={h.name} loading="lazy" decoding="async" width={72} height={40}
        onError={(e) => { if (e.currentTarget.src !== h.fallback) e.currentTarget.src = h.fallback; }}
        className="w-[72px] h-10 rounded-md object-cover border border-line" />
      {!dim && <span className="block text-center text-[11px] text-dim tabular-nums mt-0.5">{h.picks > 0 ? h.winRate.toFixed(1) + "%" : "—"}</span>}
    </li>
  );
}

function TierRow({ label, desc, grad, heroes, tip, dim }) {
  return (
    <div className="flex gap-3 rounded-xl border border-line bg-panel p-3">
      <div className={`w-20 shrink-0 rounded-lg bg-gradient-to-br ${grad} flex flex-col items-center justify-center text-center px-1 py-2`}>
        <span className="font-display text-2xl font-semibold text-white">{label}</span>
        <span className="text-[10px] leading-tight text-white/80">{desc}</span>
      </div>
      {heroes.length ? <ul className="flex flex-wrap gap-2">{heroes.map((h) => <HeroCard key={h.id} h={h} tip={tip(h)} dim={dim} />)}</ul>
        : <span className="self-center text-sm text-dim">—</span>}
    </div>
  );
}

const pill = (active) => `rounded-xl border px-3 py-2 text-sm font-semibold ${active ? "border-uv bg-panel-2 text-ink neon-ring" : "border-line bg-panel text-dim hover:text-ink"}`;

export default function Tierlist() {
  const [heroes, setHeroes] = useState(null);
  const [lanes, setLanes] = useState({});
  const [error, setError] = useState("");
  const [mode, setMode] = useState("ranked");
  const [rank, setRank] = useState(7);
  const [pos, setPos] = useState("all");
  const [pro, setPro] = useState(undefined); // undefined — не грузили, null — не удалось
  const [sort, setSort] = useState({ key: "contest", dir: -1 });
  const [updated, setUpdated] = useState("");

  useEffect(() => {
    Promise.all([loadHeroes(), loadLaneRoles()]).then(([h, l]) => {
      setHeroes(h); setLanes(l);
      const now = new Date();
      setUpdated(now.toLocaleDateString("ru-RU") + " " + now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }));
    }).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (mode === "pro" && heroes && pro === undefined) fetchProStats(heroes).then(setPro);
  }, [mode, heroes, pro]);

  const byPos = (list) => (pos === "all" ? list : list.filter((h) => h.position === pos));

  const ranked = useMemo(() => {
    if (!heroes) return null;
    const all = byPos(heroes.map((h) => {
      const picks = h[rank + "_pick"] || 0, wins = h[rank + "_win"] || 0, im = heroImg(h);
      return { id: h.id, name: h.localized_name, ...im, picks, winRate: picks > 0 ? (wins / picks) * 100 : 0, position: heroPosition(heroes, lanes, h.id) };
    }));
    let { hw } = withEnoughGames(all, [50, 20, 5], 10);
    if (hw.length < 5) hw = all;
    const parts = splitTiers(hw);
    parts[4] = parts[4].concat(all.filter((h) => !hw.includes(h)));
    return { parts, empty: hw.length === 0 };
  }, [heroes, lanes, rank, pos]); // eslint-disable-line react-hooks/exhaustive-deps

  const proView = useMemo(() => {
    if (!heroes || !pro) return null;
    const byId = Object.fromEntries((pro.heroes || []).map((x) => [x.id, x])), tot = Math.max(1, pro.total);
    const rows = byPos(heroes.map((h) => {
      const s = byId[parseInt(h.id)] || { picks: 0, bans: 0, wins: 0 }, im = heroImg(h);
      return { id: h.id, name: h.localized_name, ...im, picks: s.picks, bans: s.bans, wins: s.wins,
        winRate: s.picks > 0 ? (s.wins / s.picks) * 100 : 0, pickRate: (s.picks / tot) * 100, banRate: (s.bans / tot) * 100,
        contest: ((s.picks + s.bans) / tot) * 100, position: heroPosition(heroes, lanes, h.id) };
    }));
    const { hw, th } = withEnoughGames(rows, [10, 5, 3], 10);
    const never = rows.filter((h) => h.picks === 0);
    const k = sort.key, d = sort.dir;
    const table = rows.filter((x) => x.picks + x.bans > 0)
      .sort((a, b) => (k === "name" ? d * a.name.localeCompare(b.name, "ru") : d * (a[k] - b[k]) || b.contest - a.contest));
    const maxC = Math.max(1, ...table.map((x) => Math.max(x.pickRate, x.banRate)));
    return {
      th, parts: hw.length ? splitTiers(hw) : null,
      few: rows.filter((h) => h.picks > 0 && h.picks < th).sort((a, b) => b.picks - a.picks),
      onlyBans: never.filter((h) => h.bans > 0).sort((a, b) => b.bans - a.bans),
      untouched: never.filter((h) => h.bans === 0), table, maxC,
    };
  }, [heroes, lanes, pro, pos, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-bad">Ошибка: {error}</p>;
  if (!heroes) return <p className="text-dim" role="status">Загрузка героев…</p>;

  const COLS = [["name", "Герой"], ["pickRate", "Пик %"], ["banRate", "Бан %"], ["contest", "Пик+бан %"], ["picks", "Пики"], ["bans", "Баны"], ["winRate", "Винрейт"]];
  const sortBy = (key) => setSort((s) => (s.key === key ? { key, dir: -s.dir } : { key, dir: key === "name" ? 1 : -1 }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Режим">
        {[["ranked", "Рейтинговые игры"], ["pro", "Киберспорт"]].map(([m, t]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={pill(mode === m)}>{t}</button>
        ))}
        <span className="ml-auto text-xs text-dim">Обновлено: {updated}</span>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Позиция">
        {POSITIONS.map((p) => <button key={p.id} type="button" aria-pressed={pos === p.id} onClick={() => setPos(p.id)} className={pill(pos === p.id)}>{p.name}</button>)}
      </div>

      {mode === "ranked" && (
        <>
          <div className="flex flex-wrap gap-2" aria-label="Ранг">
            {RANKS.map((r) => (
              <button key={r.num} type="button" aria-pressed={rank === r.num} onClick={() => setRank(r.num)} className={pill(rank === r.num) + " inline-flex items-center gap-2"}>
                <span className="w-5 h-5 rounded-full grid place-items-center text-[11px] font-bold text-white" style={{ background: r.color }}>{r.num}</span>{r.name}
              </button>
            ))}
          </div>
          {ranked.empty ? <p className="text-dim">Нет данных</p> : (
            <div className="space-y-2">
              {TIERS.map(([l, desc, grad], i) => <TierRow key={l} label={l} desc={desc} grad={grad} heroes={ranked.parts[i]} tip={(h) => `${h.picks > 0 ? h.winRate.toFixed(1) + "%" : "—"} · ${h.picks} игр`} />)}
            </div>
          )}
        </>
      )}

      {mode === "pro" && (
        pro === undefined ? <p className="text-dim" role="status">Загрузка про-статистики актуального патча…</p>
        : pro === null ? (
          <div role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-bad">
            Не удалось получить про-статистику OpenDota.
            <button type="button" onClick={() => setPro(undefined)} className="ml-3 rounded-lg border border-bad px-3 py-1 text-sm font-semibold">Повторить</button>
          </div>
        ) : (
          <>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-dim">
              <span>Период: <b className="text-ink">{pro.label}</b></span>
              <span>Про-матчей с драфтом: <b className="text-ink">{pro.total}</b></span>
              {pro.since && <span>С <b className="text-ink">{new Date(pro.since * 1000).toLocaleDateString("ru-RU")}</b></span>}
            </p>
            {pro.source === "heroStats" && <p className="rounded-xl border border-line bg-panel px-4 py-3 text-sm text-dim">Данные по патчу сейчас недоступны — показана общая про-сводка OpenDota без привязки к версии игры.</p>}
            {pro.thin && pro.source !== "heroStats" && <p className="rounded-xl border border-line bg-panel px-4 py-3 text-sm text-dim">Матчей на текущем патче пока мало, цифры могут сильно колебаться{pro.label.startsWith("патчи") ? " (добавлен предыдущий патч)" : ""}.</p>}
            {proView.parts ? (
              <div className="space-y-2">
                {TIERS.map(([l, desc, grad], i) => <TierRow key={l} label={l} desc={desc} grad={grad} heroes={proView.parts[i]} tip={(x) => `${x.winRate.toFixed(1)}% · ${x.picks} игр · пик ${x.pickRate.toFixed(0)}% · бан ${x.banRate.toFixed(0)}%`} />)}
                {proView.few.length > 0 && <TierRow label="?" desc="Мало игр" grad="from-[#334155] to-[#1e293b]" heroes={proView.few} dim tip={(x) => `всего ${x.picks} ${x.picks === 1 ? "игра" : "игр"} (нужно ≥${proView.th})`} />}
              </div>
            ) : <p className="text-dim">Для выбранной позиции нет героев с достаточным числом игр.</p>}
            {(proView.onlyBans.length > 0 || proView.untouched.length > 0) && (
              <div className="space-y-2">
                {proView.onlyBans.length > 0 && <TierRow label="0" desc="Только баны" grad="from-[#334155] to-[#1e293b]" heroes={proView.onlyBans} dim tip={(x) => `не пикали · банов: ${x.bans} (${x.banRate.toFixed(0)}%)`} />}
                {proView.untouched.length > 0 && <TierRow label="0" desc="Не брали" grad="from-[#334155] to-[#1e293b]" heroes={proView.untouched} dim tip={() => "ни пиков, ни банов за период"} />}
              </div>
            )}
            <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
              <table className="w-full min-w-[560px] text-sm tabular-nums">
                <thead>
                  <tr>{COLS.map(([k, t]) => (
                    <th key={k} scope="col" aria-sort={sort.key === k ? (sort.dir < 0 ? "descending" : "ascending") : undefined} className={`px-3 py-2.5 font-medium ${k === "name" ? "text-left" : "text-right"}`}>
                      <button type="button" onClick={() => sortBy(k)} className={sort.key === k ? "text-volt" : "text-dim hover:text-ink"}>{t}{sort.key === k ? (sort.dir < 0 ? " ▼" : " ▲") : ""}</button>
                    </th>
                  ))}</tr>
                </thead>
                <tbody>
                  {proView.table.map((x) => (
                    <tr key={x.id} className="border-t border-line">
                      <td className="px-3 py-2">
                        <span className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={x.icon} alt="" width={44} height={25} loading="lazy" className="w-11 h-6 rounded object-cover" onError={(e) => { if (e.currentTarget.src !== x.fallback) e.currentTarget.src = x.fallback; }} />
                          {x.name}
                        </span>
                      </td>
                      <td className="px-3 text-right"><span className="inline-block h-1.5 rounded-full bg-volt align-middle mr-2" style={{ width: Math.round((x.pickRate / proView.maxC) * 40) }} />{x.pickRate.toFixed(1)}%</td>
                      <td className="px-3 text-right"><span className="inline-block h-1.5 rounded-full bg-bad align-middle mr-2" style={{ width: Math.round((x.banRate / proView.maxC) * 40) }} />{x.banRate.toFixed(1)}%</td>
                      <td className="px-3 text-right">{x.contest.toFixed(1)}%</td>
                      <td className="px-3 text-right">{x.picks}</td>
                      <td className="px-3 text-right">{x.bans}</td>
                      <td className="px-3 text-right">{x.picks ? x.winRate.toFixed(1) + "%" : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-dim">Пик % и бан % — доля про-матчей периода, где герой был выбран или забанен. Пик+бан % — «контест» героя в драфте.</p>
          </>
        )
      )}
    </div>
  );
}
