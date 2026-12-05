"use client";

import { planOf, timeUntilMidnight } from "@/lib/usage";

/** Полоса «анализов сегодня» для одной игры. usage — { dota, cs } из getUsage(). */
export default function LimitMeter({ user, usage, game, title }) {
  if (!user || !usage) return null;
  if (user.plan === "premium") return <p className="text-sm text-good">PREMIUM: анализы без ограничений</p>;
  const max = planOf(user)[game], used = usage[game] || 0;
  const pct = Math.min(100, Math.round((used / max) * 100));
  if (used >= max) {
    return (
      <div role="status" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3">
        <p className="font-semibold text-bad">Лимит на сегодня исчерпан</p>
        <p className="text-sm text-dim mt-1">Вы использовали все {max} анализов ({planOf(user).label}). Новые станут доступны через {timeUntilMidnight()}.</p>
      </div>
    );
  }
  return (
    <div>
      <div className="flex justify-between text-sm text-dim mb-1.5">
        <span>{title || "Анализов сегодня"}: {used} из {max}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-panel-2 overflow-hidden" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={max}>
        <div className={`h-full rounded-full ${pct >= 80 ? "bg-bad" : "bg-gradient-to-r from-uv to-volt"}`} style={{ width: pct + "%" }} />
      </div>
    </div>
  );
}
