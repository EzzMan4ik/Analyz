"use client";

import { useAuth } from "@/components/auth-provider";

/** Под карточкой тарифа: «Ваш тариф» для текущего, «Скоро» для платных. */
export default function CurrentPlanBadge({ plan }) {
  const { user } = useAuth();
  const mine = (user?.plan || (user ? "free" : null)) === plan;
  if (mine) return <p className="rounded-xl bg-panel-2 py-2.5 text-center text-sm font-semibold text-good">Ваш тариф</p>;
  if (plan === "free") return null;
  return <p className="rounded-xl border border-line py-2.5 text-center text-sm font-semibold text-dim">Оплата скоро</p>;
}
