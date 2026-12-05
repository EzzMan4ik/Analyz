import DotaStats from "./dota-stats";

export const metadata = { title: "Моя статистика Dota 2" };

export default function Page() {
  return (
    <section>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Моя статистика Dota 2</h1>
      <p className="mt-3 mb-6 text-dim max-w-2xl leading-relaxed">
        Вставьте ссылку на профиль Steam или Steam ID — покажем средние показатели, лучших героев и разбор стиля игры за выбранный период.
      </p>
      <DotaStats />
    </section>
  );
}
