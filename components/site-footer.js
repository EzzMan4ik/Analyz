import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between text-sm text-dim">
        <p>GamerAnalyzer — разбор матчей Dota 2 и CS 2. Данные: OpenDota, FACEIT, Steam.</p>
        <nav className="flex gap-5" aria-label="Нижнее меню">
          <Link href="/dota/tierlist" className="hover:text-ink">Тир-лист</Link>
          <Link href="/pricing" className="hover:text-ink">Тарифы</Link>
          <Link href="/account" className="hover:text-ink">Кабинет</Link>
        </nav>
      </div>
    </footer>
  );
}
