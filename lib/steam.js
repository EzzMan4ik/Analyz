// Распознавание Steam ID из любого формата (перенесено из legacy/index.html).
const STEAM64_BASE = BigInt("76561197960265728");

/** Ссылка на профиль / SteamID64 / STEAM_0:… / [U:1:…] / account_id / имя профиля → { steam64, accountId }. */
export async function resolveSteamInput(raw) {
  const s = String(raw || "").trim();
  let m, steam64 = null, vanity = null;
  if ((m = s.match(/steamcommunity\.com\/profiles\/(\d{17})/i))) steam64 = m[1];
  else if ((m = s.match(/steamcommunity\.com\/id\/([^/?#\s]+)/i))) vanity = decodeURIComponent(m[1]);
  else if (/^7656\d{13}$/.test(s)) steam64 = s;
  else if ((m = s.match(/^STEAM_[0-5]:([01]):(\d+)$/i))) steam64 = (BigInt(m[2]) * 2n + BigInt(m[1]) + STEAM64_BASE).toString();
  else if ((m = s.match(/^\[U:1:(\d+)\]$/i))) steam64 = (BigInt(m[1]) + STEAM64_BASE).toString();
  else if (/^\d{1,10}$/.test(s)) steam64 = (BigInt(s) + STEAM64_BASE).toString();
  else if (/^[A-Za-z0-9_-]{2,32}$/.test(s)) vanity = s;
  else throw new Error("Не удалось распознать Steam ID. Вставьте ссылку на профиль или числовой ID (steamid.xyz).");

  if (!steam64) {
    let d = null;
    try { const r = await fetch("/api/steam?action=resolve&vanity=" + encodeURIComponent(vanity)); if (r.ok) d = await r.json(); } catch {}
    if (!d?.steamid) throw new Error(`Не удалось найти профиль по имени «${vanity}». Вставьте числовой Steam ID (steamid.xyz) или ссылку вида steamcommunity.com/profiles/7656…`);
    steam64 = d.steamid;
  }
  return { steam64, accountId: (BigInt(steam64) - STEAM64_BASE).toString() };
}

export async function fetchJsonSafe(url) {
  const r = await fetch(url);
  let data = null; try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}
