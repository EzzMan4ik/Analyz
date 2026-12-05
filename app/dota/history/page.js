"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import HistoryList from "@/components/history-list";
import { loadAnalyses } from "@/lib/usage";

export default function Page() {
  const { user, loading } = useAuth();
  const [list, setList] = useState(null);
  useEffect(() => { if (user) loadAnalyses("dota2").then(setList); }, [user]);

  return (
    <section>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mb-6">История разборов Dota 2</h1>
      {loading ? <p className="text-dim">Загрузка…</p>
        : !user ? <p className="text-dim"><Link href="/login?next=/dota/history" className="text-uv-soft underline underline-offset-4">Войдите</Link>, чтобы увидеть свои разборы.</p>
        : <HistoryList analyses={list} />}
    </section>
  );
}
