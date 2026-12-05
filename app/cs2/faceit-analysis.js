"use client";

import { useEffect, useRef, useState } from "react";
import GA from "@/lib/analyzer";
import { useAuth } from "@/components/auth-provider";
import LimitMeter from "@/components/limit-meter";
import LoginGate from "@/components/login-gate";
import Metric from "@/components/metric";
import { detectPlayStyle, findSimilarPro } from "@/lib/cs-pros";
import { checkLimit, getUsage, incrementUsage, saveAnalysis } from "@/lib/usage";

const STYLE_LABELS = { awp: "AWPer", entry: "Entry Fragger", support: "Support", igl: "IGL", lurk: "Lurker", rifler: "Rifler" };

// Приводит статистику игрока из FACEIT к единому виду (как normalizeStats на старом сайте)
function normalizeStats(raw) {
  return {
    nickname: raw.nickname || raw._nick || "Игрок",
    kills: parseInt(raw.Kills || raw.kills || 0), deaths: parseInt(raw.Deaths || raw.deaths || 0), assists: parseInt(raw.Assists || raw.assists || 0),
    headshots_percentage: parseFloat(raw["Headshots %"] || raw.headshots_percentage || 0),
    adr: parseFloat(raw.ADR || raw.adr || raw["Average Damage per Round"] || 0) || parseFloat(raw.Damage || raw.damage || 0) / Math.max(1, parseInt(raw.Rounds || raw.rounds || 0) || 0),
    mvps: parseInt(raw.MVPs || raw.mvps || 0),
    entry_count: parseInt(raw["Entry Count"] || raw["Match Entry Count"] || raw.entry_count || 0),
    entry_wins: parseInt(raw["Entry Wins"] || raw["Match Entry Wins"] || raw.entry_wins || 0),
    utility_damage: parseInt(raw["Utility Damage"] || raw.utility_damage || 0),
    raw,
  };
}

const matchIdFrom = (link) => {
  const rm = link.match(/room\/(1-[a-f0-9-]+)/i), dm = link.match(/(1-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
  return rm ? rm[1] : dm ? dm[1] : link.trim();
};

/** Разбор тренера: сравнение с личной нормой игрока за 20 последних матчей FACEIT. */
function CoachBlock({ player, match }) {
  const [html, setHtml] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      let baseline = null;
      if (player.player_id) {
        try {
          const r = await fetch(`/api/faceit?path=players/${player.player_id}/games/cs2/stats&limit=21`);
          if (r.ok) baseline = GA.buildCsBaseline((await r.json()).items, match.matchId);
        } catch (e) { console.warn("Не удалось загрузить личную норму:", e); }
      }
      try {
        const stats = GA.normalizeCsStats(player.stats.raw || {}, match.rounds);
        const report = GA.analyzeCs2({ stats, level: player.level, won: player.won, map: match.map, rounds: match.rounds, baseline });
        if (alive) setHtml(GA.renderReport(report));
      } catch (e) { console.error("Ошибка разбора:", e); if (alive) setHtml(""); }
    })();
    return () => { alive = false; };
  }, [player, match]);
  if (html === null) return <p role="status" className="text-dim">Сравниваю с вашей личной нормой…</p>;
  return html ? <div className="ga-report" dangerouslySetInnerHTML={{ __html: html }} /> : null;
}

export default function FaceitAnalysis() {
  const { user, loading } = useAuth();
  const [link, setLink] = useState("");
  const [usage, setUsage] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [match, setMatch] = useState(null);
  const [idx, setIdx] = useState(0);
  const resultRef = useRef(null);

  useEffect(() => { if (user) getUsage().then(setUsage); }, [user]);

  async function run(e) {
    e.preventDefault();
    setError("");
    if (!link.trim()) { setError("Вставьте ссылку на матч FACEIT"); return; }
    if (!(await checkLimit(user, "cs"))) { setUsage(await getUsage()); setError("Лимит анализов CS 2 на сегодня исчерпан."); return; }
    const matchId = matchIdFrom(link);
    setMatch(null);
    try {
      setBusy("Загрузка матча…");
      const mr = await fetch("/api/faceit?path=matches/" + encodeURIComponent(matchId));
      if (!mr.ok) { let ed = {}; try { ed = await mr.json(); } catch {} throw new Error(ed.error?.message || ed.error || `Матч не найден (HTTP ${mr.status})`); }
      const md = await mr.json();
      setBusy("Загрузка статистики…");
      const sr = await fetch("/api/faceit?path=matches/" + encodeURIComponent(matchId) + "/stats");
      const sd = sr.ok ? await sr.json() : null;

      const f1 = md.teams?.faction1 || {}, f2 = md.teams?.faction2 || {};
      const roster = [...(f1.roster || []).map((p) => ({ ...p, team: f1.name || "Команда 1", teamId: "faction1" })),
                      ...(f2.roster || []).map((p) => ({ ...p, team: f2.name || "Команда 2", teamId: "faction2" }))];
      const s1 = md.results?.score?.faction1 ?? "?", s2 = md.results?.score?.faction2 ?? "?";
      const round0 = sd?.rounds?.[0];
      const rounds = parseInt(round0?.round_stats?.Rounds) || parseInt(s1) + parseInt(s2) || 24;
      const statsById = {};
      (round0?.teams || []).forEach((t) => (t.players || []).forEach((p) => { statsById[p.player_id] = { ...(p.player_stats || {}), _nick: p.nickname }; }));
      const players = roster.map((p) => {
        const raw = { ...(statsById[p.player_id] || {}), nickname: p.nickname };
        return { player_id: p.player_id, nickname: p.nickname, team: p.team, level: p.game_skill_level, won: md.results?.winner === p.teamId, stats: normalizeStats(raw) };
      });
      if (!players.length) throw new Error("В матче нет данных об игроках");
      const m = { matchId, map: md.voting?.map?.pick?.[0] || "Unknown", score: `${s1}:${s2}`, rounds, players };
      setMatch(m); setIdx(0);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

      // засчитываем анализ; ошибка сохранения не должна стирать готовый результат
      try {
        const ns = players[0].stats, kd = ns.deaths > 0 ? ns.kills / ns.deaths : ns.kills;
        await incrementUsage("cs");
        await saveAnalysis(user, { game: "cs2", matchId, summary: `${ns.nickname} KD:${kd.toFixed(2)} ADR:${Math.round(ns.adr)}`, kd, adr: ns.adr });
        setUsage(await getUsage());
      } catch (err) { console.warn("Не удалось сохранить анализ:", err); }
    } catch (err) { setError(err.message); }
    finally { setBusy(""); }
  }

  if (loading) return <p className="text-dim">Загрузка…</p>;
  if (!user) return <LoginGate title="Разбор матча FACEIT" next="/cs2" />;

  const p = match?.players[idx], st = p?.stats;
  let view = null;
  if (st) {
    const kd = st.deaths > 0 ? st.kills / st.deaths : st.kills, hs = st.headshots_percentage, adr = st.adr;
    const style = detectPlayStyle({ hs, adr, kd, kills: st.kills, entryKills: st.entry_count, utilDmg: st.utility_damage, assistsPerRound: st.assists / match.rounds });
    const pm = findSimilarPro(style, { hs, adr, kd, kills: st.kills, entryKills: st.entry_count, utilDmg: st.utility_damage }), pro = pm.pro;
    view = { kd, hs, adr, style, pm, pro };
  }

  return (
    <div className="space-y-6">
      <section className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Разбор матча FACEIT</h1>
        <p className="mt-3 text-dim leading-relaxed">Вставьте ссылку на комнату матча FACEIT — получите разбор тренера со сравнением с вашей личной нормой и с про-игроками.</p>
        <form onSubmit={run} className="mt-6 flex flex-col sm:flex-row gap-3">
          <label htmlFor="faceit-link" className="sr-only">Ссылка на матч FACEIT</label>
          <input id="faceit-link" value={link} onChange={(e) => setLink(e.target.value)} autoComplete="off"
            placeholder="faceit.com/ru/cs2/room/1-xxxxxxxx-…"
            className="flex-1 rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink placeholder:text-dim/70 focus:border-uv" />
          <button type="submit" disabled={!!busy} className="rounded-xl px-6 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring disabled:opacity-60">
            {busy ? "Загрузка…" : "Разобрать"}
          </button>
        </form>
        <p className="mt-2 text-sm text-dim">Матч не с FACEIT? Загрузите запись во вкладке «Разбор демки».</p>
        <div className="mt-5"><LimitMeter user={user} usage={usage} game="cs" title="Разборов CS 2 сегодня" /></div>
        {busy && <p role="status" className="mt-4 text-sm text-dim">{busy}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}
      </section>

      {match && view && (
        <div ref={resultRef} className="scroll-mt-24 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">{st.nickname} — {STYLE_LABELS[view.style] || "Rifler"}</h2>
              <p className="mt-1 text-dim">Карта {match.map} · счёт {match.score} · {match.rounds} раундов</p>
            </div>
            <span className={`rounded-xl px-4 py-2 font-semibold ${p.won ? "bg-good/15 text-good" : "bg-bad/15 text-bad"}`}>{p.won ? "Победа" : "Поражение"}</span>
          </div>

          <div>
            <label htmlFor="faceit-player" className="block text-sm text-dim mb-1.5">Игрок</label>
            <select id="faceit-player" value={idx} onChange={(e) => setIdx(parseInt(e.target.value))}
              className="w-full max-w-xl rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink focus:border-uv">
              {match.players.map((x, i) => <option key={x.player_id || i} value={i}>{x.nickname} ({x.team}) — {x.stats.kills}/{x.stats.deaths}</option>)}
            </select>
          </div>

          <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6" aria-labelledby="fc-base">
            <h3 id="fc-base" className="font-semibold text-uv-soft mb-4">Основные показатели</h3>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              <Metric label="K/D" value={view.kd.toFixed(2)} sub={"Про: " + view.pro.kd} tone={view.kd >= 1 ? "good" : "bad"} />
              <Metric label="ADR" value={Math.round(view.adr)} sub={"Про: " + Math.round(view.pro.adr)} tone={view.adr >= view.pro.adr * 0.85 ? "good" : "bad"} />
              <Metric label="Хедшоты" value={Math.round(view.hs) + "%"} sub={"Про: " + view.pro.hs + "%"} tone={view.hs >= view.pro.hs * 0.8 ? "good" : "bad"} />
              <Metric label="K/D/A" value={`${st.kills}/${st.deaths}/${st.assists}`} />
              <Metric label="MVP" value={st.mvps} />
              {st.utility_damage > 0 && <Metric label="Урон гранатами" value={st.utility_damage} sub={"Про: " + view.pro.utilDmg} tone={st.utility_damage >= 30 ? "good" : "bad"} />}
              {st.entry_count > 0 && <Metric label="Открывающие дуэли" value={st.entry_count} sub={"Выиграно " + Math.round((st.entry_wins / st.entry_count) * 100) + "%"} tone={st.entry_wins / st.entry_count >= 0.55 ? "good" : "bad"} />}
            </div>
          </section>

          <CoachBlock key={p.player_id || idx} player={p} match={match} />

          <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6" aria-labelledby="fc-pro">
            <h3 id="fc-pro" className="flex items-center gap-2 font-semibold text-uv-soft mb-4">
              <svg className="w-5 h-5" aria-hidden="true"><use href="#i-trophy" /></svg> Похожий про-игрок
            </h3>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-display text-xl font-semibold">{view.pro.nick}</p>
              <p className="text-dim">{view.pro.name} · {view.pro.team} · {view.pro.roleLabel}</p>
              <span className="rounded-md border border-uv/50 px-2 py-0.5 text-xs font-semibold text-uv-soft">Схожесть {view.pm.matchPct}%</span>
            </div>
            <p className="mt-2 text-sm text-dim">Рейтинг {view.pro.rating} · ADR {view.pro.adr} · K/D {view.pro.kd}</p>
            <p className="mt-3 leading-relaxed">{view.pro.description}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {view.pro.traits.map((t) => <li key={t} className="rounded-lg bg-panel-2 px-3 py-1 text-sm">{t}</li>)}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
