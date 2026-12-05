"use client";

import Link from "next/link";
import { isDota, timeAgo } from "@/lib/usage";

/** Список анализов из таблицы analyses. Пункты Dota открывают разбор матча заново. */
export default function HistoryList({ analyses, emptyHref = "/dota" }) {
  if (!analyses) return <p className="text-dim">Загрузка…</p>;
  if (analyses.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-panel px-4 py-6 text-center text-dim">
        Здесь появятся ваши разборы. <Link href={emptyHref} className="text-uv-soft underline underline-offset-4">Разберите первый матч</Link>.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {analyses.map((a) => {
        const dota = isDota(a);
        const row = (
          <>
            <svg className="w-5 h-5 text-volt shrink-0" aria-hidden="true"><use href={dota ? "#i-swords" : "#i-crosshair"} /></svg>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold truncate">{a.result_summary || (dota ? "GPM: " + a.gpm : "K/D: " + (parseFloat(a.kd) || 0).toFixed(2))}</span>
              {a.match_id && <span className="block text-xs text-dim truncate">Матч {a.match_id}</span>}
            </span>
            <span className="text-xs font-semibold rounded-md border border-line px-2 py-1">{dota ? "Dota 2" : "CS 2"}</span>
            <span className="text-xs text-dim whitespace-nowrap">{timeAgo(a.created_at)}</span>
          </>
        );
        const cls = "flex items-center gap-4 rounded-xl border border-line bg-panel px-4 py-3";
        return (
          <li key={a.id || a.created_at}>
            {dota && /^\d{6,13}$/.test(a.match_id || "")
              ? <Link href={"/dota?match=" + a.match_id} className={cls + " hover:neon-ring"} title="Открыть разбор (засчитается как новый анализ)">{row}</Link>
              : <div className={cls}>{row}</div>}
          </li>
        );
      })}
    </ul>
  );
}
