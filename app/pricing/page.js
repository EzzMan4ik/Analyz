import CurrentPlanBadge from "./current-plan-badge";

export const metadata = { title: "Тарифы" };

// Цены и состав — как на текущем сайте; оплата ещё не подключена
const TIERS = [
  { id: "free", name: "Бесплатный", price: "0 ₽", items: ["3 разбора Dota 2 в день", "3 разбора CS 2 в день", "История и прогресс", "Тир-лист героев"] },
  { id: "pro_dota2", name: "PRO DOTA 2", price: "199 ₽", items: ["10 разборов Dota 2 в день", "Умный тренер с планом на неделю", "Лучшие паттерны фарма", "Тайминги всех действий и предметов"] },
  { id: "pro_cs2", name: "PRO CS 2", price: "199 ₽", items: ["10 разборов CS 2 в день", "Умный тренер с планом на неделю", "Лайнапы гранат на всех картах", "FACEIT-анализ с про-сравнением"] },
  { id: "premium", name: "PREMIUM", price: "349 ₽", items: ["Всё из PRO DOTA 2 и PRO CS 2", "Разборы без ограничений", "Расширенный разбор с планом тренировок", "Более глубокий анализ ситуаций"], best: true },
];

export default function Page() {
  return (
    <section>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Тарифы</h1>
      <p className="mt-4 text-dim max-w-2xl leading-relaxed">
        Бесплатный режим доступен всегда. Подписки открывают больше разборов и расширенную аналитику — оплата появится в ближайшее время.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TIERS.map((t) => (
          <li key={t.id} className={`flex flex-col rounded-2xl border bg-panel p-6 ${t.best ? "border-uv neon-ring" : "border-line"}`}>
            <h2 className="font-display font-semibold">{t.name}</h2>
            <p className="mt-3 font-display text-3xl font-semibold">{t.price}<span className="text-base font-sans text-dim">{t.id === "free" ? "" : " / мес"}</span></p>
            <ul className="mt-5 space-y-2 text-sm text-dim flex-1">
              {t.items.map((i) => (
                <li key={i} className="flex gap-2"><svg className="w-4 h-4 mt-0.5 shrink-0 text-volt" aria-hidden="true"><use href="#i-check" /></svg>{i}</li>
              ))}
            </ul>
            <div className="mt-6"><CurrentPlanBadge plan={t.id} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
