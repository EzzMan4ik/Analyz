"use client";

import { useState } from "react";
import GA from "@/lib/analyzer";
import Metric from "@/components/metric";
import { fetchJsonSafe, resolveSteamInput } from "@/lib/steam";

const WEAPONS = { ak47: "AK-47", m4a1: "M4A4 / M4A1-S", awp: "AWP", glock: "Glock-18", hkp2000: "USP-S / P2000", deagle: "Desert Eagle", famas: "FAMAS", galilar: "Galil AR", ssg08: "SSG 08", p250: "P250", aug: "AUG", sg556: "SG 553", mp7: "MP7", mp9: "MP9", mac10: "MAC-10", ump45: "UMP-45", bizon: "PP-Bizon", nova: "Nova", xm1014: "XM1014", m249: "M249", negev: "Negev", tec9: "Tec-9", fiveseven: "Five-SeveN", elite: "Dual Berettas", mag7: "MAG-7", sawedoff: "Sawed-Off", p90: "P90", g3sg1: "G3SG1", scar20: "SCAR-20", knife: "Нож", hegrenade: "Граната", molotov: "Молотов" };
const fmt = (n) => n.toLocaleString("ru-RU");

/** «Моя статистика» CS 2 из Steam за всё время (перенос fetchCsSteamStats). */
export default function CsStats() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [res, setRes] = useState(null);

  async function load(e) {
    e.preventDefault();
    if (!input.trim()) { setError("Введите Steam ID или ссылку на профиль"); return; }
    setError(""); setRes(null);
    try {
      setBusy("Определяем аккаунт…");
      const { steam64 } = await resolveSteamInput(input);
      setBusy("Загрузка статистики CS 2…");
      const r = await fetchJsonSafe("/api/steam?action=cs2&steamid=" + steam64);
      if (!r.ok || !r.data) throw new Error(r.data?.error || `Не удалось получить данные Steam (HTTP ${r.status})`);
      const st = r.data.stats;
      let coach = "";
      if (st) { try { coach = GA.renderReport(GA.analyzeCs2Profile(st)); } catch (err) { console.warn("Ошибка разбора профиля:", err); } }
      setRes({ ...r.data, coach });
    } catch (err) { setError(err.message); }
    finally { setBusy(""); }
  }

  const st = res?.stats, prof = res?.profile || {}, pt = res?.playtime || {};
  const g = (k) => Number(st?.[k]) || 0;
  const kills = g("total_kills"), deaths = g("total_deaths"), kd = deaths > 0 ? kills / deaths : null;
  const hours = pt.forever ? Math.round(pt.forever / 60) : st?.total_time_played ? Math.round(st.total_time_played / 3600) : 0;
  const weapons = st ? Object.keys(WEAPONS).map((w) => ({ name: WEAPONS[w], kills: g("total_kills_" + w) })).filter((w) => w.kills > 0).sort((a, b) => b.kills - a.kills).slice(0, 6) : [];

  return (
    <div className="space-y-6">
      <form onSubmit={load} className="max-w-2xl">
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="cs-steam" className="sr-only">Steam ID или ссылка на профиль</label>
          <input id="cs-steam" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off"
            placeholder="steamcommunity.com/profiles/7656… или Steam ID"
            className="flex-1 rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink placeholder:text-dim/70 focus:border-uv" />
          <button type="submit" disabled={!!busy} className="rounded-xl px-6 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring disabled:opacity-60">
            {busy ? "Загрузка…" : "Показать"}
          </button>
        </div>
        <p className="mt-2 text-sm text-dim">Steam отдаёт статистику за всё время. В настройках приватности Steam пункт «Игровые данные» должен быть «Открытый».</p>
        {busy && <p role="status" className="mt-3 text-sm text-dim">{busy}</p>}
        {error && <p role="alert" className="mt-3 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}
      </form>

      {res && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {prof.avatarmedium && <img src={prof.avatarmedium} alt="" width={64} height={64} className="w-16 h-16 rounded-xl border border-line" />}
            <div className="flex-1 min-w-0">
              <h2 className="font-display text-2xl font-semibold truncate">{prof.personaname || "Игрок"}</h2>
              <p className="text-dim">CS 2{hours ? ` · ${fmt(hours)} ч в игре` : ""}{pt.twoWeeks ? ` · за 2 недели ${Math.round(pt.twoWeeks / 60)} ч` : ""}</p>
            </div>
            {kd != null && <span className={`rounded-xl px-4 py-2 font-semibold ${kd >= 1 ? "bg-good/15 text-good" : "bg-bad/15 text-bad"}`}>K/D {kd.toFixed(2)}</span>}
          </div>

          {!st ? (
            <div role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3">
              <p className="font-semibold text-bad">Статистика недоступна</p>
              <p className="mt-1 text-sm text-dim">{res.statsError === "private"
                ? "Игровые данные профиля скрыты. В Steam откройте Профиль → Редактировать профиль → Приватность и поставьте «Игровые данные» = «Открытый», затем повторите."
                : "Steam не вернул статистику CS 2 для этого аккаунта (возможно, в CS 2 ещё нет сыгранных матчей)."}</p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                <Metric label="K/D" value={kd != null ? kd.toFixed(2) : "—"} />
                <Metric label="Убийства" value={fmt(kills)} />
                <Metric label="Смерти" value={fmt(deaths)} />
                {kills > 0 && <Metric label="Хедшоты" value={Math.round((g("total_kills_headshot") / kills) * 100) + "%"} />}
                {g("total_shots_fired") > 0 && <Metric label="Точность" value={Math.round((g("total_shots_hit") / g("total_shots_fired")) * 100) + "%"} />}
                {g("total_rounds_played") > 0 && g("total_damage_done") > 0 && <Metric label="Урон за раунд (≈)" value={Math.round(g("total_damage_done") / g("total_rounds_played"))} />}
                {g("total_matches_played") > 0 && <Metric label="Винрейт" value={Math.round((g("total_matches_won") / g("total_matches_played")) * 100) + "%"} sub={`${g("total_matches_won")} побед / ${g("total_matches_played") - g("total_matches_won")} поражений`} tone={g("total_matches_won") / g("total_matches_played") >= 0.5 ? "good" : "bad"} />}
                {g("total_mvps") > 0 && <Metric label="MVP" value={fmt(g("total_mvps"))} />}
                {g("total_planted_bombs") > 0 && <Metric label="Бомб заложено" value={fmt(g("total_planted_bombs"))} />}
                {g("total_defused_bombs") > 0 && <Metric label="Бомб разминировано" value={fmt(g("total_defused_bombs"))} />}
              </div>
              {res.coach && <div className="ga-report" dangerouslySetInnerHTML={{ __html: res.coach }} />}
              {weapons.length > 0 && (
                <section className="rounded-2xl border border-line bg-panel p-5" aria-labelledby="cs-w">
                  <h3 id="cs-w" className="font-semibold text-uv-soft mb-3">Топ оружия</h3>
                  <ul className="divide-y divide-line">
                    {weapons.map((w) => (
                      <li key={w.name} className="flex items-center gap-3 py-2">
                        <span className="flex-1 font-semibold">{w.name}</span>
                        <span className="text-sm text-dim">{fmt(w.kills)} убийств</span>
                        <span className="w-12 text-right font-semibold tabular-nums text-volt">{kills ? Math.round((w.kills / kills) * 100) : 0}%</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
