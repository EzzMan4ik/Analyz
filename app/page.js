import Link from "next/link";

export default function Home() {
  return (
    <section className="py-6 sm:py-12">
      <svg viewBox="0 0 500 156" className="w-full max-w-md h-auto" role="img" aria-label="GamerAnalyzer"><use href="#ga-word" /></svg>
      <h1 className="mt-8 font-display text-3xl sm:text-5xl font-semibold tracking-tight max-w-3xl leading-tight">
        Разбор вашего матча, как от тренера — за минуту
      </h1>
      <p className="mt-5 text-dim text-lg max-w-2xl leading-relaxed">
        Вставьте ссылку на матч Dota 2 или загрузите запись CS 2. Сайт найдёт ошибки с точными минутами, покажет сильные стороны и даст план тренировок на неделю.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/dota" className="px-6 py-3 rounded-xl font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">Разобрать матч Dota 2</Link>
        <Link href="/cs2" className="px-6 py-3 rounded-xl font-semibold border border-line bg-panel hover:neon-ring">Разобрать демку CS 2</Link>
      </div>
    </section>
  );
}
