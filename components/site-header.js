"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";

const NAV = [
  { href: "/dota", label: "Dota 2" },
  { href: "/cs2", label: "CS 2" },
  { href: "/account", label: "Кабинет" },
  { href: "/pricing", label: "Тарифы" },
];

export default function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuth();
  const isActive = (href) => path === href || path.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/80 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="GamerAnalyzer — на главную">
          <svg viewBox="0 0 280 330" className="w-8 h-9" aria-hidden="true"><use href="#ga-mark" /></svg>
          <span className="font-display font-semibold tracking-tight text-uv-soft hidden sm:inline">GamerAnalyzer</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Разделы">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${isActive(n.href) ? "text-ink bg-panel-2 neon-ring" : "text-dim hover:text-ink"}`}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {loading ? null : user ? (
            <Link href="/account" className="px-3 py-2 rounded-lg text-sm font-semibold text-uv-soft border border-line hover:neon-ring" title="Личный кабинет">
              {user.login}
            </Link>
          ) : (
            <Link href="/login" className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring">
              Войти
            </Link>
          )}
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav"
            className="md:hidden w-10 h-10 grid place-items-center rounded-lg border border-line text-uv-soft" aria-label="Меню">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" className="md:hidden border-t border-line px-4 py-3 flex flex-col gap-1" aria-label="Разделы">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
              className={`px-3 py-3 rounded-lg font-semibold ${isActive(n.href) ? "text-ink bg-panel-2" : "text-dim"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
