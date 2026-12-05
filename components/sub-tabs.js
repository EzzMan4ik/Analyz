"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Вкладки внутри раздела (Dota 2 / CS 2). tabs: [{ href, label, icon }] */
export default function SubTabs({ tabs }) {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-2 mb-8" aria-label="Подразделы">
      {tabs.map((t) => {
        const active = path === t.href;
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${active ? "border-uv bg-panel-2 text-ink neon-ring" : "border-line bg-panel text-dim hover:text-ink"}`}>
            {t.icon && <svg className="w-4.5 h-4.5 text-volt" aria-hidden="true"><use href={"#" + t.icon} /></svg>}
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
