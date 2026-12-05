"use client";

import { useState } from "react";
import GA from "@/lib/analyzer";
import { DOTA_API, heroById, heroImg, heroName, loadHeroes, setMyDotaAccount } from "@/lib/dota";
import { fetchJsonSafe, resolveSteamInput } from "@/lib/steam";

const PERIODS = [[7, "7 дней"], [30, "30 дней"], [90, "90 дней"], [0, "Всё время"]];
const RANK_NAMES = ["", "Рекрут", "Страж", "Рыцарь", "Герой", "Легенда", "Властелин", "Божество", "Титан"];
const PROJECT = ["start_time", "hero_id", "player_slot", "radiant_win", "duration", "kills", "deaths", "assists", "gold_per_min", "xp_per_min", "last_hits", "hero_damage"].map((f) => "project=" + f).join("&");

function Metric({ label, value, sub, tone }) {
  return (
    <div className="rounded-xl border border-line bg-panel-2 p-4 text-center">
      <p className="text-xs text-dim">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold">{value}</p>
      {sub && <p className={`mt-1 text-xs ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : "text-dim"}`}>{sub}</p>}
    </div>
  );
}

/** «Моя статистика» Dota 2 по открытому профилю (перенос fetchSteamStats). */
export default function DotaStats() {
  const [input, setInput] = useState("");
  const [period, setPeriod] = useState(7);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [res, setRes] = useState(null);

  async function load(e) {
    e.preventDefault();
    if (!input.trim()) { setError("Введите Steam ID или ссылку на профиль"); return; }
    setError(""); setRes(null);
    try {
      setBusy("Определяем аккаунт…");
      const { accountId: acc } = await resolveSteamInput(input);
      setMyDotaAccount(acc); // разбор матча потом сам выберет этого игрока
      setBusy("Загрузка профиля…");
      const p = await fetchJsonSafe(DOTA_API + "players/" + acc);
      if (!p.ok || !p.data?.profile) throw new Error("Профиль Dota 2 не найден. Проверьте ID и включите в Dota 2 «Предоставлять публичный доступ к данным матчей».");
      setBusy("Загрузка матчей…");
      let matches = [];
      const mr = await fetchJsonSafe(`${DOTA_API}players/${acc}/matches?limit=100&${PROJECT}${period > 0 ? "&date=" + period : ""}`);
      if (mr.ok && Array.isArray(mr.data)) matches = mr.data;
      else {
        const rr = await fetchJsonSafe(DOTA_API + "players/" + acc + "/recentMatches");
        if (rr.ok && Array.isArray(rr.data)) {
          const from = Math.floor(Date.now() / 1000) - period * 86400;
          matches = period > 0 ? rr.data.filter((m) => (m.start_time || 0) >= from) : rr.data;
        }
      }
      setBusy("Анализ героев…");
      const hr = await fetchJsonSafe(DOTA_API + "players/" + acc + "/heroes" + (period > 0 ? "?date=" + period : ""));
      const heroesData = hr.ok && Array.isArray(hr.data) ? hr.data : [];
      const heroes = await loadHeroes().catch(() => []);
      let coach = "";
      if (matches.length) { try { coach = GA.renderReport(GA.analyzeDotaProfile(matches, heroesData, (id) => heroName(heroes, id))); } catch (err) { console.warn("Ошибка разбора профиля:", err); } }
      setRes({ profile: p.data, matches, heroesData, heroes, coach });
    } catch (err) { setError(err.message); }
    finally { setBusy(""); }
  }

  const m = res?.matches || [], total = m.length;
  const sum = (f) => m.reduce((s, x) => s + (x[f] || 0), 0);
  const wins = m.filter((x) => x.radiant_win === x.player_slot < 128).length, wr = total ? Math.round((wins / total) * 100) : 0;
  const avg = (f, dg = 0) => (total ? (sum(f) / total).toFixed(dg) : "0");
  const prof = res?.profile?.profile || {}, rankN = res?.profile?.rank_tier ? Math.floor(res.profile.rank_tier / 10) : 0;
  const topHeroes = (res?.heroesData || []).filter((h) => h.games > 0).sort((a, b) => b.games - a.games).slice(0, 8);

  return (
    <div className="space-y-6">
      <form onSubmit={load} className="max-w-2xl space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="steam-id" className="sr-only">Steam ID или ссылка на профиль</label>
          <input id="steam-id" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off"
            placeholder="steamcommunity.com/profiles/7656… или Steam ID"
            className="flex-1 rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink placeholder:text-dim/70 focus:border-uv" />
          <button type="submit" disabled={!!busy} className="rounded-xl px-6 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring disabled:opacity-60">
            {busy ? "Загрузка…" : "Показать"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Период">
          {PERIODS.map(([d, t]) => (
            <button key={d} type="button" aria-pressed={period === d} onClick={() => setPeriod(d)}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold ${period === d ? "border-uv bg-panel-2 text-ink neon-ring" : "border-line bg-panel text-dim hover:text-ink"}`}>{t}</button>
          ))}
        </div>
        {busy && <p role="status" className="text-sm text-dim">{busy}</p>}
        {error && <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}
      </form>

      {res && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {prof.avatarmedium && <img src={prof.avatarmedium} alt="" width={64} height={64} className="w-16 h-16 rounded-xl border border-line" />}
            <div className="flex-1 min-w-0">
              <h2 className="font-display text-2xl font-semibold truncate">{prof.personaname || "Неизвестный"}</h2>
              <p className="text-dim">Матчей: {total}{RANK_NAMES[rankN] ? " · ранг: " + RANK_NAMES[rankN] : ""}</p>
            </div>
            {total > 0 && <span className={`rounded-xl px-4 py-2 font-semibold ${wr >= 50 ? "bg-good/15 text-good" : "bg-bad/15 text-bad"}`}>{wr}% побед</span>}
          </div>

          {total === 0 ? (
            <p className="rounded-xl border border-line bg-panel px-4 py-4 text-dim">За выбранный период матчей не найдено. Выберите больший период или проверьте, что в Dota 2 включён публичный доступ к данным матчей.</p>
          ) : (
            <>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                <Metric label="Винрейт" value={wr + "%"} sub={`${wins} побед / ${total - wins} поражений`} tone={wr >= 50 ? "good" : "bad"} />
                <Metric label="K/D/A" value={`${avg("kills", 1)}/${avg("deaths", 1)}/${avg("assists", 1)}`} />
                <Metric label="GPM" value={avg("gold_per_min")} />
                <Metric label="XPM" value={avg("xp_per_min")} />
                <Metric label="Ластхиты" value={avg("last_hits")} />
                <Metric label="Урон за матч" value={Math.round(sum("hero_damage") / total / 1000) + "K"} />
                <Metric label="Длительность" value={Math.floor(sum("duration") / total / 60) + " мин"} />
              </div>
              {res.coach && <div className="ga-report" dangerouslySetInnerHTML={{ __html: res.coach }} />}
              {topHeroes.length > 0 && (
                <section className="rounded-2xl border border-line bg-panel p-5" aria-labelledby="top-h">
                  <h3 id="top-h" className="font-semibold text-uv-soft mb-3">Топ героев</h3>
                  <ul className="divide-y divide-line">
                    {topHeroes.map((h) => {
                      const hw = Math.round((h.win / h.games) * 100), info = heroById(res.heroes, h.hero_id);
                      return (
                        <li key={h.hero_id} className="flex items-center gap-3 py-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {info && <img src={heroImg(info).icon} alt="" width={56} height={31} className="w-14 h-8 rounded object-cover" />}
                          <span className="flex-1 font-semibold">{heroName(res.heroes, h.hero_id)}</span>
                          <span className="text-sm text-dim">{h.games} игр · {h.win} побед</span>
                          <span className={`w-12 text-right font-semibold tabular-nums ${hw >= 50 ? "text-good" : "text-bad"}`}>{hw}%</span>
                        </li>
                      );
                    })}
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
