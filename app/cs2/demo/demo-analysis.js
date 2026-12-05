"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import GA from "@/lib/analyzer";
import CS2Demo from "@/lib/cs2demo";
import { useAuth } from "@/components/auth-provider";
import LimitMeter from "@/components/limit-meter";
import LoginGate from "@/components/login-gate";
import { checkLimit, getUsage, incrementUsage, saveAnalysis } from "@/lib/usage";

const MAX_BYTES = 900 * 1024 * 1024;
const getNick = () => { try { return localStorage.getItem("ga_cs_nick") || ""; } catch { return ""; } };
const setNick = (n) => { try { localStorage.setItem("ga_cs_nick", n); } catch {} };

const ERRORS = {
  BZ2: ["Это архив .bz2", "Записи матчмейкинга и Premier приходят в архиве .bz2. Распакуйте его программой 7-Zip (получится файл .dem) и загрузите снова."],
  NOT_DEMO: ["Это не запись матча CS 2", "Нужен .dem, .dem.zst или .dem.gz — кнопка «Скачать демо» на странице матча FACEIT."],
};

/** Разбор демо-записи прямо в браузере: файл не покидает компьютер (перенос legacy/cs2/cs2ui.js). */
export default function DemoAnalysis() {
  const { user, loading } = useAuth();
  const [usage, setUsage] = useState(null);
  const [progress, setProgress] = useState(null); // { p, text }
  const [msg, setMsg] = useState(null); // [title, text]
  const [match, setMatch] = useState(null);
  const [pid, setPid] = useState("");
  const [over, setOver] = useState(false);
  const worker = useRef(null);
  const resultRef = useRef(null);

  useEffect(() => { if (user) getUsage().then(setUsage); }, [user]);
  useEffect(() => () => worker.current?.terminate(), []);

  const players = useMemo(() => (match ? CS2Demo.listPlayers(match) : []), [match]);
  const reportHtml = useMemo(() => {
    if (!match || !pid) return "";
    try { return GA.renderReport(CS2Demo.analyze(match, pid, (id) => match.players[id]?.name || "соперник")); }
    catch (e) { console.error(e); return ""; }
  }, [match, pid]);

  async function onParsed(raw, fileName) {
    setProgress(null);
    let M;
    try {
      M = CS2Demo.buildMatch(raw);
      const list = CS2Demo.listPlayers(M);
      if (!list.length || M.rounds.length < 8) { setMsg(["Мало данных", "В записи слишком мало раундов для разбора. Загрузите полную запись матча."]); return; }
      const nick = getNick().toLowerCase();
      const def = list.find((p) => (p.name || "").toLowerCase() === nick) || list.slice().sort((a, b) => b.k - a.k)[0];
      setMatch(M); setPid(def.id);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

      // засчитываем один раз за загруженную запись; ошибка сохранения не стирает отчёт
      try {
        const s = CS2Demo.analyze(M, def.id, (id) => M.players[id]?.name).stats || {};
        await incrementUsage("cs");
        await saveAnalysis(user, { game: "cs2", matchId: (fileName || "demo").slice(0, 60), summary: `${s.name || "игрок"} K/D:${s.kills || 0}/${s.deaths || 0} ADR:${s.adr || 0}`, kd: s.deaths ? s.kills / s.deaths : s.kills || 0, adr: s.adr || 0 });
        setUsage(await getUsage());
      } catch (e) { console.warn("demo save", e?.message); }
    } catch (err) {
      console.error(err);
      setMsg(["Не удалось построить разбор", "Запись прочиталась, но структура данных необычная. Попробуйте другой матч."]);
    }
  }

  async function handleFile(file) {
    if (!file || progress) return;
    setMsg(null); setMatch(null); setPid("");
    if (!(await checkLimit(user, "cs"))) { setUsage(await getUsage()); setMsg(["Лимит на сегодня исчерпан", "Разборы CS 2 снова станут доступны после полуночи по Москве."]); return; }
    if (file.size > MAX_BYTES) { setMsg(["Файл слишком большой", "Максимум 900 МБ. Загрузите сжатую запись FACEIT (.dem.zst) или обычный .dem."]); return; }
    setProgress({ p: 2, text: "Читаю файл…" });
    let buf;
    try { buf = await file.arrayBuffer(); }
    catch { setProgress(null); setMsg(["Не хватило памяти", "Не удалось прочитать файл. Закройте лишние вкладки и попробуйте ещё раз."]); return; }
    worker.current?.terminate();
    let w;
    try { w = worker.current = new Worker("/cs2/cs2worker.js"); }
    catch { setProgress(null); setMsg(["Браузер не поддерживается", "Для разбора нужен современный браузер (Chrome, Edge, Firefox)."]); return; }
    w.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === "progress") { setProgress({ p: m.p, text: m.text }); return; }
      w.terminate(); worker.current = null;
      if (m.type === "done") { onParsed(m.raw, file.name); return; }
      setProgress(null);
      setMsg(ERRORS[m.code] || ["Не удалось разобрать запись", "Возможно, не хватило памяти или запись повреждена. Закройте лишние вкладки и попробуйте ещё раз. Подробность: " + m.message]);
    };
    w.onerror = () => { w.terminate(); worker.current = null; setProgress(null); setMsg(["Ошибка разбора", "Разборщик остановился. Обновите страницу и повторите."]); };
    w.postMessage({ buffer: buf }, [buf]);
  }

  if (loading) return <p className="text-dim">Загрузка…</p>;
  if (!user) return <LoginGate title="Разбор демо-записи CS 2" next="/cs2/demo" />;

  const teams = { A: "Команда A", B: "Команда B", "?": "Игроки" };
  return (
    <div className="space-y-6">
      <section className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Разбор демо-записи CS 2</h1>
        <p className="mt-3 text-dim leading-relaxed">Загрузите запись матча — сайт найдёт ошибки в разменах, позициях, гранатах и закупах. Разбор идёт прямо в браузере: файл никуда не отправляется.</p>
        <div className="mt-5"><LimitMeter user={user} usage={usage} game="cs" title="Разборов CS 2 сегодня" /></div>

        <label htmlFor="demo-file"
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); handleFile(e.dataTransfer.files?.[0]); }}
          className={`mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-5 py-10 text-center ${over ? "border-volt bg-volt/10" : "border-uv/50 bg-panel hover:border-volt"}`}>
          <svg className="w-9 h-9 text-volt" aria-hidden="true"><use href="#i-crosshair" /></svg>
          <span className="font-semibold">Перетащите файл сюда или нажмите, чтобы выбрать</span>
          <span className="text-sm text-dim">.dem.zst (FACEIT), .dem, .dem.gz · до 900 МБ</span>
        </label>
        <input id="demo-file" type="file" accept=".dem,.zst,.gz,.bz2" className="sr-only"
          onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
        <p className="mt-2 text-sm text-dim">Где взять: на странице матча FACEIT — «Скачать демо». Для Premier и обычного матчмейкинга распакуйте архив .bz2 (7-Zip) и загрузите получившийся .dem.</p>

        {progress && (
          <div className="mt-5" role="status">
            <div className="h-2 rounded-full bg-panel-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-uv to-volt transition-all" style={{ width: progress.p + "%" }} /></div>
            <p className="mt-2 text-sm text-dim">{progress.text}</p>
          </div>
        )}
        {msg && (
          <div role="alert" className="mt-5 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3">
            <p className="font-semibold text-bad">{msg[0]}</p>
            <p className="mt-1 text-sm text-dim">{msg[1]}</p>
          </div>
        )}
      </section>

      {match && (
        <div ref={resultRef} className="scroll-mt-24 space-y-5">
          <div>
            <label htmlFor="demo-player" className="block text-sm text-dim mb-1.5">Игрок для разбора — выберите себя</label>
            <select id="demo-player" value={pid} onChange={(e) => { setPid(e.target.value); setNick(match.players[e.target.value]?.name || ""); }}
              className="w-full max-w-xl rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink focus:border-uv">
              {["A", "B", "?"].map((t) => {
                const list = players.filter((p) => p.team === t);
                return list.length ? (
                  <optgroup key={t} label={teams[t]}>
                    {list.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.k}/{p.d}/{p.a}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
          </div>
          {reportHtml && <div className="ga-report" dangerouslySetInnerHTML={{ __html: reportHtml }} />}
        </div>
      )}
    </div>
  );
}
