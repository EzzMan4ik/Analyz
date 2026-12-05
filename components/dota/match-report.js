"use client";

import { useMemo } from "react";
import GA from "@/lib/analyzer";
import { heroById, heroName, ITEM_NAMES, matchPositions, mmss, POS_NAMES, PRO_BENCH } from "@/lib/dota";

const Ico = ({ id, className = "w-5 h-5" }) => <svg className={className} aria-hidden="true"><use href={"#" + id} /></svg>;
const block = "rounded-2xl border border-line bg-panel p-5 sm:p-6";
const signed = (n) => (n > 0 ? "+" : "") + n;

function Metric({ label, value, sub, tone }) {
  return (
    <div className="rounded-xl border border-line bg-panel-2 p-4 text-center">
      <p className="text-xs text-dim">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold">{value}</p>
      {sub && <p className={`mt-1 text-xs ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : "text-dim"}`}>{sub}</p>}
    </div>
  );
}

/** Разбор одного игрока матча (перенос buildDotaAnalysis со старого сайта). */
export default function MatchReport({ data, heroes, playerIndex, onPlayerChange, parsed }) {
  const players = useMemo(() => data.players || [], [data]);
  const player = players[playerIndex];
  const posArr = useMemo(() => matchPositions(heroes, data), [heroes, data]);

  const coachHtml = useMemo(() => {
    if (!player) return "";
    const pos = posArr[playerIndex]?.pos || 1, approx = !!posArr[playerIndex]?.approx;
    const oi = GA.findLaneOpponent(players, posArr, playerIndex), hi = heroById(heroes, player.hero_id);
    try {
      return GA.renderReport(GA.analyzeDota(GA.normalizeDotaPlayer(player, data, pos, heroName(heroes, player.hero_id), {
        opp: oi >= 0 ? players[oi] : null,
        oppName: oi >= 0 ? heroName(heroes, players[oi].hero_id) : null,
        heroKey: hi?.name,
        nameByKey: (k) => heroes?.find((x) => x.name === k)?.localized_name,
        approxPos: approx,
      })));
    } catch (e) { console.error("Ошибка разбора:", e); return ""; }
  }, [data, heroes, player, playerIndex, players, posArr]);

  if (!player) return <p className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-bad">Игрок не найден</p>;

  const isRad = player.player_slot < 128, won = isRad ? data.radiant_win : !data.radiant_win;
  const pos = posArr[playerIndex]?.pos || 1, approx = !!posArr[playerIndex]?.approx;
  const bm = PRO_BENCH[pos] || PRO_BENCH[1];
  const k = player.kills || 0, d = player.deaths || 0, a = player.assists || 0;
  const gpm = player.gold_per_min || 0, xpm = player.xp_per_min || 0, apm = player.actions_per_min ?? null;
  const rs = data.radiant_score || 0, ds = data.dire_score || 0, teamKills = isRad ? rs : ds;
  const kp = teamKills > 0 ? Math.round(((k + a) / teamKills) * 100) : 0;
  const lhT = player.lh_t || [], [lh10, lh20, lh30] = [10, 20, 30].map((m) => (lhT.length > m ? lhT[m] : null));

  // ключевые предметы: первая покупка каждого
  const seen = {}, items = [];
  (player.purchase_log || []).forEach((p) => {
    if (ITEM_NAMES[p.key] && !seen[p.key]) { seen[p.key] = 1; items.push({ key: p.key, name: ITEM_NAMES[p.key], time: p.time }); }
  });
  items.sort((x, y) => x.time - y.time);
  const blink = items.find((p) => p.key === "blink");

  // линия против соперника на 10-й минуте
  const oi = GA.findLaneOpponent(players, posArr, playerIndex), opp = oi >= 0 ? players[oi] : null;
  const at10 = (p, f) => (p?.[f] || [])[10];
  const lane = opp && at10(player, "gold_t") != null && at10(opp, "gold_t") != null
    ? [["Золото", "gold_t"], ["Опыт", "xp_t"], ["Ластхиты", "lh_t"], ["Денаи", "dn_t"]]
        .map(([t, f]) => [t, at10(player, f), at10(opp, f)]).filter((r) => r[1] != null && r[2] != null)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {heroName(heroes, player.hero_id)} — {POS_NAMES[pos]}
            {approx && <span className="ml-2 text-base font-sans font-medium text-dim">(примерно)</span>}
          </h2>
          <p className="mt-1 text-dim">Длительность {mmss(data.duration || 0)} · {isRad ? "Radiant" : "Dire"} · счёт {rs}:{ds}</p>
        </div>
        <span className={`rounded-xl px-4 py-2 font-semibold ${won ? "bg-good/15 text-good" : "bg-bad/15 text-bad"}`}>{won ? "Победа" : "Поражение"}</span>
      </div>

      <div>
        <label htmlFor="dota-player" className="block text-sm text-dim mb-1.5">Игрок</label>
        <select id="dota-player" value={playerIndex} onChange={(e) => onPlayerChange(parseInt(e.target.value))}
          className="w-full max-w-xl rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink focus:border-uv">
          {players.map((p, i) => (
            <option key={i} value={i}>
              {heroName(heroes, p.hero_id)} — {p.personaname || (p.account_id ? "Игрок #" + p.account_id : "Аноним")} ({p.player_slot < 128 ? "Radiant" : "Dire"}) — {p.kills}/{p.deaths}/{p.assists}
            </option>
          ))}
        </select>
      </div>

      {coachHtml && <div className="ga-report" dangerouslySetInnerHTML={{ __html: coachHtml }} />}

      <section className={block} aria-labelledby="base-h">
        <h3 id="base-h" className="font-semibold text-uv-soft mb-4">Базовые показатели</h3>
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          <Metric label="GPM" value={gpm} sub={"Про: " + bm.gpm} tone={gpm >= bm.gpm ? "good" : "bad"} />
          <Metric label="XPM" value={xpm} sub={"Про: " + bm.xpm} tone={xpm >= bm.xpm ? "good" : "bad"} />
          <Metric label="K/D/A" value={`${k}/${d}/${a}`} sub={`Участие: ${kp}%`} />
          {apm != null && <Metric label="APM" value={apm} sub="Про: 250+" tone={apm >= 200 ? "good" : "bad"} />}
          <Metric label="Урон" value={((player.hero_damage || 0) / 1000).toFixed(1) + "K"} />
          <Metric label="Башни" value={((player.tower_damage || 0) / 1000).toFixed(1) + "K"} />
          <Metric label="Ластхиты" value={player.last_hits || 0} />
        </div>
      </section>

      {lane && (
        <section className={block} aria-labelledby="lane-h">
          <h3 id="lane-h" className="flex items-center gap-2 font-semibold text-uv-soft mb-4"><Ico id="i-swords" /> Линия против {heroName(heroes, opp.hero_id)} · 10 мин</h3>
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="text-dim"><th className="text-left font-medium py-2" /><th className="text-right font-medium">Вы</th><th className="text-right font-medium">{heroName(heroes, opp.hero_id)}</th><th className="text-right font-medium">Разница</th></tr></thead>
            <tbody>
              {lane.map(([t, me, op]) => {
                const df = Math.round(me - op);
                return (
                  <tr key={t} className="border-t border-line">
                    <td className="py-2 text-dim">{t}</td><td className="text-right">{Math.round(me)}</td><td className="text-right text-dim">{Math.round(op)}</td>
                    <td className={`text-right font-semibold ${df > 0 ? "text-good" : df < 0 ? "text-bad" : "text-dim"}`}>{signed(df)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {parsed && lhT.length > 0 && (
        <section className={block} aria-labelledby="farm-h">
          <h3 id="farm-h" className="font-semibold text-uv-soft mb-4">Фарм по минутам (ластхиты)</h3>
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="text-dim"><th className="text-left font-medium py-2">Время</th><th className="text-right font-medium">10 мин</th><th className="text-right font-medium">20 мин</th><th className="text-right font-medium">30 мин</th></tr></thead>
            <tbody>
              <tr className="border-t border-line"><td className="py-2">Вы</td>{[lh10, lh20, lh30].map((v, i) => <td key={i} className="text-right">{v ?? "—"}</td>)}</tr>
              <tr className="border-t border-line text-dim"><td className="py-2">Про ({bm.name})</td><td className="text-right">{bm.lh10}</td><td className="text-right">{bm.lh20}</td><td className="text-right">{bm.lh30}</td></tr>
              {lh10 != null && lh20 != null && lh30 != null && (
                <tr className="border-t border-line"><td className="py-2">Разница</td>
                  {[lh10 - bm.lh10, lh20 - bm.lh20, lh30 - bm.lh30].map((v, i) => <td key={i} className={`text-right font-semibold ${v >= 0 ? "text-good" : "text-bad"}`}>{signed(v)}</td>)}
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {items.length > 0 && (
        <section className={block} aria-labelledby="items-h">
          <h3 id="items-h" className="font-semibold text-uv-soft mb-4">Ключевые предметы</h3>
          <ul className="flex flex-wrap gap-2">
            {items.map((p) => (
              <li key={p.key} className="rounded-lg border border-line bg-panel-2 px-3 py-1.5 text-sm">{p.name} — <span className="text-volt tabular-nums">{mmss(p.time)}</span></li>
            ))}
          </ul>
          {blink && blink.time / 60 > bm.blink + 3 && <p className="mt-3 text-sm"><strong className="text-bad">Blink в {mmss(blink.time)}</strong> — поздновато для {bm.name}.</p>}
          {blink && blink.time / 60 <= bm.blink + 1 && <p className="mt-3 text-sm"><strong className="text-good">Blink в {mmss(blink.time)}</strong> — отлично.</p>}
        </section>
      )}
    </div>
  );
}
