// Тарифы, суточные лимиты и история анализов (логика из legacy/index.html).
import { supabase } from "@/lib/supabase";

export const PLANS = {
  free: { dota: 3, cs: 3, label: "Бесплатный" },
  pro_dota2: { dota: 10, cs: 3, label: "PRO DOTA 2" },
  pro_cs2: { dota: 3, cs: 10, label: "PRO CS 2" },
  premium: { dota: 999, cs: 999, label: "PREMIUM" },
};
export const planOf = (user) => PLANS[user?.plan] || PLANS.free;

// Сутки лимита считаются по Москве (так же их считает функция consume_analysis в базе)
export const mskToday = () => new Date(Date.now() + 3 * 3600000).toISOString().split("T")[0];

export function timeUntilMidnight() {
  const now = new Date(), mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const d = mid - now;
  return `${Math.floor(d / 3600000)} ч ${Math.floor((d % 3600000) / 60000)} мин`;
}

/** Сколько анализов сделано сегодня: { dota, cs }. */
export async function getUsage() {
  try {
    const r = await supabase().from("usage_daily").select("dota,cs").eq("day", mskToday()).maybeSingle();
    if (r.data) return { dota: r.data.dota || 0, cs: r.data.cs || 0 };
  } catch {}
  return { dota: 0, cs: 0 };
}

/** Можно ли сделать ещё один анализ игры game ('dota' | 'cs'). */
export async function checkLimit(user, game) {
  if (!user) return false;
  if (user.plan === "premium") return true;
  const usage = await getUsage();
  return usage[game] < planOf(user)[game];
}

/** Засчитать анализ (лимит проверяет и сама база). */
export async function incrementUsage(game) {
  try { await supabase().rpc("consume_analysis", { p_game: game }); }
  catch (e) { console.warn("consume_analysis", e?.message); }
}

export async function saveAnalysis(user, { game, matchId = "", summary = "", kd = 0, adr = 0, gpm = 0, wr = 0 }) {
  if (!user) return;
  try {
    await supabase().from("analyses").insert({ user_login: user.login, game, match_id: matchId, result_summary: summary, kd, adr, gpm, wr });
  } catch (e) { console.warn("saveAnalysis", e?.message); }
}

/** Последние 50 анализов пользователя (RLS отдаёт только свои). game: 'dota2' | 'cs2' | null. */
export async function loadAnalyses(game) {
  try {
    let q = supabase().from("analyses").select("*").order("created_at", { ascending: false }).limit(50);
    if (game) q = q.eq("game", game);
    const r = await q;
    return r.data || [];
  } catch { return []; }
}

export const isDota = (a) => a.game === "dota2" || a.game === "dota";
export const isCs = (a) => a.game === "cs2" || a.game === "cs";

export function timeAgo(dateStr) {
  const s = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (s < 60) return "только что";
  if (s < 3600) return `${Math.floor(s / 60)} мин назад`;
  if (s < 86400) return `${Math.floor(s / 3600)} ч назад`;
  return `${Math.floor(s / 86400)} дн назад`;
}
