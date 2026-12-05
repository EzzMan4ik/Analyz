import Link from "next/link";
import ReportPreview from "@/components/report-preview";

const STEPS = [
  ["Дайте матч", "Ссылку или номер матча Dota 2, ссылку на матч FACEIT или файл записи CS 2."],
  ["Подождите минуту", "Сайт сравнит каждую вашу минуту с нормами вашей роли и найдёт, где матч был проигран."],
  ["Тренируйте главное", "Получите главную ошибку с минутами, сильные стороны и упражнения на неделю."],
];

const GAMES = [
  { href: "/dota", title: "Dota 2", icon: "i-swords", cta: "Разобрать матч Dota 2",
    points: ["Смерти: кто, когда и сколько золота вы отдали", "Линия против соперника на 10-й минуте", "Фарм, тайминги предметов, варды и стаки", "Тир-лист героев по вашему рангу"] },
  { href: "/cs2/demo", title: "CS 2", icon: "i-crosshair", cta: "Разобрать демку CS 2",
    points: ["Вклад в раунды: какие убийства и смерти что решили", "Размены, одиночные выходы, позиции смертей", "Гранаты, закупы и экономика команды", "Матч FACEIT — сравнение с вашей нормой"] },
];

export default function Home() {
  return (
    <div className="space-y-24 sm:space-y-28 pb-8">
      <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] pt-2 sm:pt-8">
        <div>
          <svg viewBox="0 0 500 156" className="w-full max-w-[19rem] h-auto" role="img" aria-label="GamerAnalyzer"><use href="#ga-word" /></svg>
          <h1 className="mt-8 font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight leading-[1.08]">
            Тренерский разбор вашего матча за минуту
          </h1>
          <p className="mt-6 max-w-xl text-lg text-dim leading-relaxed">
            Dota 2 и CS 2. Не просто цифры, а ответ на вопрос «почему проиграли»: главная ошибка с точными минутами и план, что тренировать дальше.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dota" className="rounded-xl px-6 py-3.5 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">Разобрать матч Dota 2</Link>
            <Link href="/cs2/demo" className="rounded-xl border border-line bg-panel px-6 py-3.5 font-semibold hover:neon-ring">Разобрать демку CS 2</Link>
          </div>
          <p className="mt-4 text-sm text-dim">Бесплатно — 3 разбора каждой игры в день.</p>
        </div>
        <ReportPreview />
      </section>

      <section aria-labelledby="how-h">
        <h2 id="how-h" className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Как это работает</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative pl-14">
              <span className="absolute left-0 top-0 grid w-10 h-10 place-items-center rounded-xl border border-uv/50 font-display font-semibold text-uv-soft">{i + 1}</span>
              <p className="font-semibold text-lg">{t}</p>
              <p className="mt-1.5 text-dim leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="games-h">
        <h2 id="games-h" className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Что разбирает сайт</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {GAMES.map((g) => (
            <article key={g.title} className="flex flex-col rounded-3xl border border-line bg-panel p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="grid w-11 h-11 place-items-center rounded-xl bg-panel-2 text-volt"><svg className="w-6 h-6" aria-hidden="true"><use href={"#" + g.icon} /></svg></span>
                <h3 className="font-display text-2xl font-semibold">{g.title}</h3>
              </div>
              <ul className="mt-6 space-y-3 flex-1">
                {g.points.map((p) => (
                  <li key={p} className="flex gap-3 leading-relaxed"><svg className="w-5 h-5 mt-0.5 shrink-0 text-uv" aria-hidden="true"><use href="#i-check" /></svg>{p}</li>
                ))}
              </ul>
              <Link href={g.href} className="mt-8 self-start rounded-xl border border-uv/60 px-5 py-3 font-semibold text-uv-soft hover:neon-ring">{g.cta}</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-gradient-to-br from-[#1b1440] to-[#0d1430] p-8 sm:p-12 text-center">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Разберите последний матч</h2>
        <p className="mt-3 text-dim max-w-xl mx-auto">Регистрация по email, без карты. Разбор появится в истории, а в кабинете — график вашего прогресса.</p>
        <Link href="/login" className="mt-7 inline-block rounded-xl px-7 py-3.5 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">Создать аккаунт</Link>
      </section>
    </div>
  );
}
