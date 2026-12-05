"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import LimitMeter from "@/components/limit-meter";
import ProgressChart from "./progress-chart";
import HistoryList from "@/components/history-list";
import { getUsage, loadAnalyses, isCs, isDota, planOf } from "@/lib/usage";

const ACHIEVEMENTS = [
  { icon: "i-pad", name: "Первый анализ", desc: "Проведён 1 анализ", ok: (t) => t.total >= 1 },
  { icon: "i-chart", name: "Аналитик", desc: "5 анализов", ok: (t) => t.total >= 5 },
  { icon: "i-trophy", name: "Про-игрок", desc: "20 анализов", ok: (t) => t.total >= 20 },
  { icon: "i-swords", name: "Dota 2 мастер", desc: "10 анализов Dota 2", ok: (t) => t.dota >= 10 },
  { icon: "i-crosshair", name: "CS 2 снайпер", desc: "10 анализов CS 2", ok: (t) => t.cs >= 10 },
  { icon: "i-gem", name: "Сотня", desc: "100 анализов", ok: (t) => t.total >= 100 },
];

const Icon = ({ id, className = "w-5 h-5" }) => <svg className={className} aria-hidden="true"><use href={"#" + id} /></svg>;
const card = "rounded-2xl border border-line bg-panel p-5 sm:p-6";

export default function AccountView() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [usage, setUsage] = useState(null);
  const [analyses, setAnalyses] = useState(null);

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace("/login?next=/account"); return; }
    getUsage().then(setUsage);
    loadAnalyses(null).then(setAnalyses);
  }, [loading, user, router]);

  if (loading || !user) return <p className="text-dim">Загрузка…</p>;

  const list = analyses || [];
  const totals = { total: list.length, dota: list.filter(isDota).length, cs: list.filter(isCs).length };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">{user.login}</h1>
          <p className="mt-2 text-dim">{user.email} · тариф <span className="text-uv-soft font-semibold">{planOf(user).label}</span></p>
        </div>
        <div className="flex gap-2">
          <Link href="/pricing" className="rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:neon-ring">Тарифы</Link>
          <button type="button" onClick={async () => { await signOut(); router.replace("/"); }}
            className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-dim hover:text-ink">Выйти</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[["Всего анализов", totals.total], ["Dota 2", totals.dota], ["CS 2", totals.cs]].map(([t, v]) => (
          <div key={t} className={card}>
            <p className="text-sm text-dim">{t}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{analyses ? v : "…"}</p>
          </div>
        ))}
      </div>

      <section className={card} aria-labelledby="limits-h">
        <h2 id="limits-h" className="font-semibold mb-4">Лимит на сегодня</h2>
        <div className="space-y-4">
          <LimitMeter user={user} usage={usage} game="dota" title="Dota 2" />
          {user.plan !== "premium" && <LimitMeter user={user} usage={usage} game="cs" title="CS 2" />}
        </div>
      </section>

      <section className={card} aria-labelledby="progress-h">
        <h2 id="progress-h" className="font-semibold mb-4">Прогресс</h2>
        {analyses ? <ProgressChart analyses={list} /> : <p className="text-dim">Загрузка…</p>}
      </section>

      <section aria-labelledby="ach-h">
        <h2 id="ach-h" className="font-semibold mb-3">Достижения</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((a) => {
            const got = a.ok(totals);
            return (
              <li key={a.name} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${got ? "border-uv/50 bg-panel-2" : "border-line bg-panel opacity-50"}`}>
                <span className={got ? "text-volt" : "text-dim"}><Icon id={a.icon} className="w-7 h-7" /></span>
                <span>
                  <span className="block font-semibold text-sm">{a.name}</span>
                  <span className="block text-xs text-dim">{a.desc}{got ? "" : " — ещё не получено"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="hist-h">
        <h2 id="hist-h" className="font-semibold mb-3">История анализов</h2>
        <HistoryList analyses={analyses} />
      </section>
    </div>
  );
}
