import Link from "next/link";

export default function NotFound() {
  return (
    <section className="py-16 max-w-xl">
      <p className="font-display text-6xl font-semibold text-uv-soft">404</p>
      <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold">Такой страницы нет</h1>
      <p className="mt-3 text-dim">Возможно, ссылка устарела. Начните с разбора матча.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/dota" className="rounded-xl px-5 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">Dota 2</Link>
        <Link href="/cs2" className="rounded-xl border border-line bg-panel px-5 py-3 font-semibold hover:neon-ring">CS 2</Link>
      </div>
    </section>
  );
}
