// Витрина на главной: фрагмент настоящего разбора (Dota 2, матч 9087865327, Earthshaker, хард-саппорт).
// Цифры и тексты — из выдачи lib/analyzer.js для этого матча, не придуманы.
const FACTS = [["Варды", "6+11", "первый обсервер на 18:47"], ["TP-свитки", "0", "слишком мало"], ["Стаки", "1", "почти нет"]];
const TIMELINE = [["10:22", "bad", "Смерть от Shadow Shaman — враги получили 401 золота"], ["14:05", "good", "Куплен Blink Dagger"], ["30:52", "bad", "Смерть в решающей драке, затем ещё две до конца игры"]];

export default function ReportPreview() {
  return (
    <figure className="rounded-3xl border border-uv/40 bg-panel/90 p-5 sm:p-6 neon-ring">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display font-semibold">Earthshaker — хард-саппорт</p>
          <p className="text-sm text-dim">Поражение · 34:46 · 4/8/12</p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-semibold leading-none">23<span className="text-base text-dim">/100</span></p>
          <p className="mt-1 text-xs text-bad">слабый матч</p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-line bg-panel-2 p-4">
        <p className="text-sm font-semibold text-bad">Главная проблема: смерти в конце игры</p>
        <p className="mt-1.5 text-sm leading-relaxed">В решающем отрезке (30:52, 33:37, 34:02) вы погибли 3 раза — игра закончилась вскоре после этого.</p>
        <p className="mt-3 border-l-2 border-uv pl-3 text-sm text-dim leading-relaxed">Держите деньги на выкуп и выходите на драку только рядом с союзниками, а не раньше их.</p>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2">
        {FACTS.map(([l, v, s]) => (
          <div key={l} className="rounded-xl border border-line bg-panel-2 px-3 py-2.5">
            <dt className="text-xs text-dim">{l}</dt>
            <dd className="font-display text-lg font-semibold">{v}</dd>
            <dd className="text-[11px] leading-tight text-bad">{s}</dd>
          </div>
        ))}
      </dl>

      <ol className="mt-4 space-y-1.5">
        {TIMELINE.map(([t, tone, text]) => (
          <li key={t} className={`flex gap-3 rounded-lg bg-white/[.03] px-3 py-2 text-sm border-l-2 ${tone === "good" ? "border-good" : "border-bad"}`}>
            <span className="font-semibold text-volt tabular-nums">{t}</span><span>{text}</span>
          </li>
        ))}
      </ol>
      <figcaption className="mt-4 text-xs text-dim">Фрагмент настоящего разбора матча 9087865327</figcaption>
    </figure>
  );
}
