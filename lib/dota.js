// Данные и помощники раздела Dota 2 (перенесено из legacy/index.html без изменения логики).
import GA from "@/lib/analyzer";

export const DOTA_API = "/api/dota/"; // прокси к OpenDota (next.config.mjs)

// ---------- герои ----------
let heroesP = null, laneP = null;

/** heroStats OpenDota — один раз за сессию. */
export function loadHeroes() {
  if (!heroesP) heroesP = fetch(DOTA_API + "heroStats").then((r) => {
    if (!r.ok) throw new Error("OpenDota недоступен (HTTP " + r.status + ")");
    return r.json();
  }).catch((e) => { heroesP = null; throw e; });
  return heroesP;
}

/** Основная линия каждого героя по сценариям OpenDota: { heroId: laneRole }. */
export function loadLaneRoles() {
  if (!laneP) laneP = fetch(DOTA_API + "scenarios/laneRoles").then((r) => (r.ok ? r.json() : [])).then((ld) => {
    const byHero = {}, best = {};
    ld.forEach((e) => { const h = parseInt(e.hero_id); (byHero[h] ||= {})[e.lane_role] = (byHero[h][e.lane_role] || 0) + (parseInt(e.games) || 0); });
    Object.keys(byHero).forEach((h) => { let bg = 0; Object.keys(byHero[h]).forEach((l) => { if (byHero[h][l] > bg) { bg = byHero[h][l]; best[h] = parseInt(l); } }); });
    return best;
  }).catch(() => ({}));
  return laneP;
}

export const heroById = (heroes, id) => (heroes || []).find((x) => parseInt(x.id) === parseInt(id)) || null;
export const heroName = (heroes, id) => heroById(heroes, id)?.localized_name || "Hero #" + id;
export function heroImg(h) {
  const ip = (h?.img || "").replace(/^\//, "");
  return { icon: "https://cdn.cloudflare.steamstatic.com/" + ip, fallback: DOTA_API + (h?.icon || "") };
}

// ---------- позиции ----------
const roleFlags = (h) => {
  const r = h?.roles || [];
  return { s: r.some((x) => x.includes("Support")), c: r.includes("Carry"), d: r.includes("Durable"), i: r.includes("Initiator"), e: r.includes("Escape"), n: r.includes("Nuker") };
};

/** Позиция героя для тир-листа (по ролям и основной линии). */
export function heroPosition(heroes, laneRoles, hid) {
  const id = parseInt(hid), h = heroById(heroes, id);
  if (!h) return null;
  const { s, c, d, i, e, n } = roleFlags(h), l = laneRoles?.[id];
  if (l === 2) return 2;
  if (l === 3) { if (s && !c) return e || i ? 4 : 5; return 3; }
  if (l === 4) return 4;
  if (s && !c) return e || i ? 4 : 5;
  if (c && s) return e || i ? 4 : 5;
  if (l === 1) return 1;
  if (c && !d && !i) return 1;
  if (d || i) return 3;
  if (n) return 2;
  return 1;
}

/** Позиция игрока в конкретном матче (запасной вариант, если GA.assignDotaPositions упал). */
function matchPosition(heroes, p) {
  const lr = p.lane_role || 0, { s, c, e, i } = roleFlags(heroById(heroes, p.hero_id));
  if (lr === 2) return 2;
  if (lr === 4) return 4;
  if (lr === 1) return s && !c ? 5 : 1;
  if (lr === 3) { if (s && !c) return e || i ? 4 : 5; return 3; }
  if (s && !c) return e || i ? 4 : 5;
  return 1;
}

/** Позиции 1–5 для всех 10 игроков: [{ pos, approx }]. */
export function matchPositions(heroes, data) {
  try { return GA.assignDotaPositions(data.players || [], (id) => heroById(heroes, id)); }
  catch { return (data.players || []).map((p) => ({ pos: matchPosition(heroes, p), approx: true })); }
}

export const POS_NAMES = ["—", "Керри", "Мид", "Оффлейнер", "Саппорт", "Хард-саппорт"];

export const PRO_BENCH = {
  1: { lh10: 50, lh20: 150, lh30: 250, gpm: 700, xpm: 680, name: "керри", blink: 18 },
  2: { lh10: 45, lh20: 130, lh30: 200, gpm: 650, xpm: 720, name: "мида", blink: 12 },
  3: { lh10: 30, lh20: 80, lh30: 150, gpm: 500, xpm: 480, name: "оффлейнера", blink: 13 },
  4: { lh10: 15, lh20: 40, lh30: 80, gpm: 400, xpm: 380, name: "саппорта", blink: 20 },
  5: { lh10: 10, lh20: 25, lh30: 50, gpm: 350, xpm: 320, name: "хард-саппорта", blink: 25 },
};

export const ITEM_NAMES = { blink: "Blink Dagger", black_king_bar: "BKB", assault: "Assault Cuirass", shivas_guard: "Shiva's Guard", radiance: "Radiance", manta: "Manta Style", butterfly: "Butterfly", monkey_king_bar: "MKB", abyssal_blade: "Abyssal Blade", scythe_of_vyse: "Scythe of Vyse", orchid: "Orchid", bloodthorn: "Bloodthorn", hurricane_pike: "Hurricane Pike", sphere: "Linken's Sphere", greater_crit: "Daedalus", satanic: "Satanic", heart: "Heart of Tarrasque", travel_boots: "Boots of Travel", force_staff: "Force Staff", eul: "Eul's Scepter", silver_edge: "Silver Edge", spirit_vessel: "Spirit Vessel", solar_crest: "Solar Crest", guardian_greaves: "Guardian Greaves", arcane_boots: "Arcane Boots", phase_boots: "Phase Boots", power_treads: "Power Treads", tranquil_boots: "Tranquil Boots", aghanims_shard: "Aghanim's Shard", ultimate_scepter: "Aghanim's Scepter", refresher: "Refresher Orb", pipe: "Pipe of Insight", crimson_guard: "Crimson Guard", lotus_orb: "Lotus Orb", mekansm: "Mekansm", vladmir: "Vladmir's Offering", hand_of_midas: "Hand of Midas", bfury: "Battle Fury", desolator: "Desolator", skull_basher: "Skull Basher", crystalys: "Crystalys", armlet_of_mordiggian: "Armlet", glimmer_cape: "Glimmer Cape", veil_of_discord: "Veil of Discord", rod_of_atos: "Rod of Atos", dragon_lance: "Dragon Lance", aether_lens: "Aether Lens", octarine_core: "Octarine Core", sange_and_yasha: "Sange and Yasha", kaya_and_sange: "Kaya and Sange", mask_of_madness: "Mask of Madness", ethereal_blade: "Ethereal Blade" };

export const mmss = (sec) => Math.floor(sec / 60) + ":" + String(Math.abs(sec) % 60).padStart(2, "0");

/** Номер матча из ссылки OpenDota / Dotabuff / STRATZ или из самого числа. */
export function extractMatchId(link) {
  const s = String(link || "").trim(), m = s.match(/matches\/(\d{6,13})/i) || s.match(/(\d{6,13})/);
  return m ? m[1] : "";
}

// ---------- «мой аккаунт» Dota (из «Моей статистики») ----------
export const myDotaAccount = () => { try { return parseInt(localStorage.getItem("ga_dota_account") || "0") || 0; } catch { return 0; } };
export const setMyDotaAccount = (acc) => { try { localStorage.setItem("ga_dota_account", String(acc)); } catch {} };
export function pickPlayerIndex(data) {
  const acc = myDotaAccount(), ps = data.players || [];
  if (acc) for (let i = 0; i < ps.length; i++) if (parseInt(ps[i].account_id) === acc) return i;
  return 0;
}

// ---------- парсинг матча OpenDota ----------
// OpenDota парсит запись по запросу POST /request/{id}; один матч не чаще раза в 10 минут.
const pendGet = () => { try { return JSON.parse(localStorage.getItem("ga_parse_pending") || "{}") || {}; } catch { return {}; } };
const pendSet = (o) => { try { localStorage.setItem("ga_parse_pending", JSON.stringify(o)); } catch {} };

export async function requestParse(matchId) {
  const pend = pendGet(), now = Date.now();
  Object.keys(pend).forEach((k) => { if (now - pend[k] > 3 * 3600e3) delete pend[k]; });
  if (pend[matchId] && now - pend[matchId] < 10 * 60e3) { pendSet(pend); return { ok: true, already: true }; }
  try {
    const r = await fetch(DOTA_API + "request/" + matchId, { method: "POST" });
    let j = null; try { j = await r.json(); } catch {}
    if (!r.ok || j?.error) return { ok: false, error: j?.error || "HTTP " + r.status };
    pend[matchId] = now; pendSet(pend);
    return { ok: true };
  } catch { return { ok: false, error: "нет связи с OpenDota" }; }
}
export function clearParsePending(matchId) { const p = pendGet(); delete p[matchId]; pendSet(p); }

/** Матч из OpenDota: null, если OpenDota его ещё не знает (404 / пустой список игроков). */
export async function fetchMatch(matchId, fresh) {
  const r = await fetch(DOTA_API + "matches/" + matchId + (fresh ? "?_t=" + Date.now() : ""), fresh ? { cache: "no-store" } : undefined);
  if (!r.ok) { if (r.status === 404) return null; throw new Error("OpenDota недоступен (HTTP " + r.status + "), попробуйте через минуту"); }
  const d = await r.json().catch(() => null);
  return d?.players?.length ? d : null;
}

export const isParsed = (d) => GA.isDotaParsed(d);
