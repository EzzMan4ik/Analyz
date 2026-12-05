"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import LimitMeter from "@/components/limit-meter";
import MatchReport from "@/components/dota/match-report";
import { checkLimit, getUsage, incrementUsage, saveAnalysis } from "@/lib/usage";
import { clearParsePending, extractMatchId, fetchMatch, heroName, isParsed, loadHeroes, pickPlayerIndex, requestParse } from "@/lib/dota";

const POLL_MS = 20000, WATCH_MAX_MS = 10 * 60e3;
const fmtElapsed = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

export default function DotaAnalysis() {
  const { user, loading: authLoading } = useAuth();
  const [link, setLink] = useState("");
  const [usage, setUsage] = useState(null);
  const [phase, setPhase] = useState("idle"); // idle | loading | notfound | result
  const [progress, setProgress] = useState({ pct: 0, text: "" });
  const [error, setError] = useState("");
  const [heroes, setHeroes] = useState(null);
  const [data, setData] = useState(null);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [matchId, setMatchId] = useState("");
  const [watch, setWatch] = useState(null); // { matchId, startTime, countOnDone, started }
  const [parse, setParse] = useState(null); // { status: wait|done|error|timeout, title, text }
  const [now, setNow] = useState(0); // часы для «Прошло: m:ss», тикают только во время ожидания
  const startedFor = useRef("");
  const resultRef = useRef(null);

  useEffect(() => { if (user) getUsage().then(setUsage); }, [user]);

  // засчитать анализ и записать в историю (как finishDota на старом сайте)
  const finish = useCallback(async (d, id, heroesList) => {
    const pi = pickPlayerIndex(d), pp = d.players[pi] || d.players[0];
    await incrementUsage("dota");
    await saveAnalysis(user, { game: "dota2", matchId: id, summary: `${heroName(heroesList, pp.hero_id)} GPM:${pp.gold_per_min} K/D:${pp.kills}/${pp.deaths}`, gpm: pp.gold_per_min || 0 });
    setUsage(await getUsage());
  }, [user]);

  const run = useCallback(async (rawLink) => {
    setError("");
    const id = extractMatchId(rawLink);
    if (!/^\d{6,13}$/.test(id)) { setError("Не удалось найти номер матча. Вставьте ссылку OpenDota, Dotabuff, STRATZ или номер матча из клиента Dota 2."); return; }
    if (!(await checkLimit(user, "dota"))) { setUsage(await getUsage()); setError("Лимит анализов Dota 2 на сегодня исчерпан."); return; }
    startedFor.current = id;
    setWatch(null); setParse(null); setData(null); setMatchId(id);
    window.history.replaceState(null, "", "/dota?match=" + id);
    setPhase("loading"); setProgress({ pct: 15, text: "Загрузка героев…" });
    try {
      const hs = heroes || (await loadHeroes().catch(() => []));
      setHeroes(hs);
      setProgress({ pct: 40, text: "Данные матча…" });
      const d = await fetchMatch(id);
      if (!d) {
        // OpenDota ещё не знает матч: просим загрузить и разобрать, результат покажем сам
        setPhase("notfound");
        setParse({ status: "wait", title: "Запрашиваем матч у OpenDota…", text: "" });
        setWatch({ matchId: id, countOnDone: true, started: Date.now() });
        return;
      }
      setProgress({ pct: 100, text: "Готово" });
      setData(d); setPlayerIndex(pickPlayerIndex(d)); setPhase("result");
      if (!isParsed(d)) {
        setParse({ status: "wait", title: "Запрашиваем парсинг матча у OpenDota…", text: "" });
        setWatch({ matchId: id, startTime: d.start_time, countOnDone: false, started: Date.now() });
      }
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      await finish(d, id, hs);
    } catch (e) {
      setPhase("idle"); setError("Ошибка: " + e.message);
    }
  }, [heroes, user, finish]);

  // ссылка вида /dota?match=123 — запускаем разбор сразу после входа (один раз)
  useEffect(() => {
    if (authLoading || !user) return;
    const id = new URLSearchParams(window.location.search).get("match");
    if (id && startedFor.current !== id) { setLink(id); run(id); }
  }, [authLoading, user]); // eslint-disable-line react-hooks/exhaustive-deps

  // ожидание парсинга OpenDota: запрос, затем проверка раз в ~20–30 с, максимум 10 минут
  useEffect(() => {
    if (!watch) return;
    let stopped = false;
    const iv = setInterval(() => setNow(Date.now()), 1000); // первую секунду «Прошло: 0:00»
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      const rq = await requestParse(watch.matchId);
      if (stopped) return;
      if (!rq.ok) { setParse({ status: "error", title: "Не удалось запросить парсинг", text: `OpenDota ответил: ${rq.error}. Подождите минуту и попробуйте снова — у бесплатного OpenDota есть лимит запросов.` }); return; }
      setParse({ status: "wait", title: "OpenDota разбирает матч…", text: "" });
      let delay = POLL_MS;
      while (!stopped && Date.now() - watch.started < WATCH_MAX_MS) {
        await sleep(delay);
        if (stopped) return;
        try {
          const d = await fetchMatch(watch.matchId, true);
          if (d && isParsed(d)) {
            if (stopped) return;
            clearParsePending(watch.matchId);
            const hs = heroes || (await loadHeroes().catch(() => []));
            setData(d); setPhase("result");
            setPlayerIndex((pi) => (d.players[pi] ? pi : pickPlayerIndex(d)));
            setParse({ status: "done", title: "Матч разобран — отчёт обновлён", text: "Добавлены лайнинг против соперника, ранние смерти, темп фарма и ход игры по золоту команды." });
            if (watch.countOnDone) await finish(d, watch.matchId, hs);
            return;
          }
        } catch {}
        delay = Math.min(POLL_MS * 1.5, delay + POLL_MS / 4);
      }
      if (!stopped) setParse({ status: "timeout", title: "OpenDota пока не разобрал матч", text: "Очередь бывает загружена — проверьте ещё раз через несколько минут." });
    })();
    return () => { stopped = true; clearInterval(iv); };
  }, [watch]); // eslint-disable-line react-hooks/exhaustive-deps

  if (authLoading) return <p className="text-dim">Загрузка…</p>;
  if (!user) {
    return (
      <section className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Разбор матча Dota 2</h1>
        <p className="mt-4 text-dim leading-relaxed">Чтобы разобрать матч, войдите в аккаунт: бесплатно — 3 разбора в день, история сохраняется.</p>
        <Link href="/login?next=/dota" className="mt-6 inline-block rounded-xl px-6 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">Войти</Link>
      </section>
    );
  }

  const old = watch?.startTime && now / 1000 - watch.startTime > 14 * 86400;
  const waitText = parse?.status === "wait" && watch
    ? `Обычно это занимает 1–10 минут. ${phase === "result" ? "Разбор ниже построен на итоговой статистике и обновится сам, как только появятся данные по минутам. " : ""}Прошло: ${fmtElapsed(Math.max(0, now - watch.started))}.${old ? " Матчу больше двух недель — запись могла быть уже удалена Valve, тогда разобрать его не получится." : ""}`
    : parse?.text;

  return (
    <div className="space-y-6">
      <section className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Разбор матча Dota 2</h1>
        <p className="mt-3 text-dim leading-relaxed">Вставьте ссылку на матч (OpenDota, Dotabuff, STRATZ) или его номер — получите разбор с ошибками по минутам и советами.</p>
        <form className="mt-6 flex flex-col sm:flex-row gap-3" onSubmit={(e) => { e.preventDefault(); run(link); }}>
          <label htmlFor="dota-link" className="sr-only">Ссылка или номер матча</label>
          <input id="dota-link" value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" autoComplete="off"
            placeholder="Например, 7891234567 или dotabuff.com/matches/7891234567"
            className="flex-1 rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink placeholder:text-dim/70 focus:border-uv" />
          <button type="submit" disabled={phase === "loading"}
            className="rounded-xl px-6 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring disabled:opacity-60">
            {phase === "loading" ? "Загрузка…" : "Разобрать"}
          </button>
        </form>
        <p className="mt-2 text-sm text-dim">Профиль игрока в Dota 2 должен быть открытым.</p>
        <div className="mt-5"><LimitMeter user={user} usage={usage} game="dota" title="Разборов Dota 2 сегодня" /></div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}
        {phase === "loading" && (
          <div className="mt-5" role="status">
            <div className="h-2 rounded-full bg-panel-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-uv to-volt transition-all" style={{ width: progress.pct + "%" }} /></div>
            <p className="mt-2 text-sm text-dim">{progress.text}</p>
          </div>
        )}
      </section>

      <div ref={resultRef} className="scroll-mt-24 space-y-5">
        {parse && (
          <div role="status" className={`flex gap-3 rounded-2xl border px-4 py-4 ${parse.status === "done" ? "border-good/40 bg-good/10" : parse.status === "wait" ? "border-volt/40 bg-volt/10" : "border-bad/40 bg-bad/10"}`}>
            <svg className={`w-5 h-5 mt-0.5 shrink-0 ${parse.status === "wait" ? "text-volt animate-spin [animation-duration:2s]" : parse.status === "done" ? "text-good" : "text-bad"}`} aria-hidden="true">
              <use href={"#i-" + (parse.status === "done" ? "check" : parse.status === "wait" ? "clock" : "warn")} />
            </svg>
            <div>
              <p className="font-semibold">{parse.title}</p>
              {waitText && <p className="text-sm text-dim mt-1">{waitText}</p>}
              {(parse.status === "timeout" || parse.status === "error") && (
                <button type="button" onClick={() => setWatch({ ...watch, matchId, started: Date.now() })}
                  className="mt-2 rounded-lg border border-volt px-3 py-1.5 text-sm font-semibold text-volt">Проверить ещё раз</button>
              )}
            </div>
          </div>
        )}
        {phase === "notfound" && <p className="text-dim">Матч {matchId} пока не обработан OpenDota. Мы запросили загрузку и разбор — отчёт появится здесь автоматически.</p>}
        {phase === "result" && data && (
          <MatchReport data={data} heroes={heroes} playerIndex={playerIndex} onPlayerChange={setPlayerIndex} parsed={isParsed(data)} />
        )}
      </div>
    </div>
  );
}
