import Link from "next/link";

/** Экран «войдите, чтобы пользоваться разбором» (разборы тратят суточный лимит аккаунта). */
export default function LoginGate({ title, next }) {
  return (
    <section className="max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-4 text-dim leading-relaxed">Чтобы сделать разбор, войдите в аккаунт: бесплатно — 3 разбора в день, история сохраняется.</p>
      <Link href={"/login?next=" + encodeURIComponent(next)} className="mt-6 inline-block rounded-xl px-6 py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">Войти</Link>
    </section>
  );
}
