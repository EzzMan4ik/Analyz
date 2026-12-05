import Link from "next/link";

// Заглушка раздела, пока он переносится со старого сайта
export default function ComingSoon({ title, stage, children }) {
  return (
    <section className="max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-4 text-dim leading-relaxed">{children}</p>
      <p className="mt-6 inline-block rounded-xl border border-line bg-panel px-4 py-3 text-sm text-uv-soft">
        Раздел переносится на новую версию сайта — этап {stage}. Пока он работает на{" "}
        <Link href="https://analyz-gold.vercel.app" className="underline underline-offset-4 hover:text-ink">старом сайте</Link>.
      </p>
    </section>
  );
}
