import Tierlist from "./tierlist";

export const metadata = { title: "Тир-лист героев Dota 2", description: "Тиры героев Dota 2 по винрейту для каждого ранга и про-статистика пиков и банов актуального патча." };

export default function Page() {
  return (
    <section>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Тир-лист героев Dota 2</h1>
      <p className="mt-3 mb-6 text-dim max-w-2xl leading-relaxed">
        Тиры строятся по винрейту. «Рейтинговые игры» — статистика по рангам, «Киберспорт» — про-матчи актуального патча с долей пиков и банов.
      </p>
      <Tierlist />
    </section>
  );
}
