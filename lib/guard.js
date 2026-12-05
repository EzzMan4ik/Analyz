// Общая защита серверных обработчиков /api/* (перенесено из legacy/api/_guard.js).
//  • запросы с чужих сайтов (по заголовкам Origin / Sec-Fetch-Site) отклоняются;
//  • лимит запросов с одного IP, чтобы нельзя было выбрать квоту ключей Steam / FACEIT / STRATZ.
// shortcut: лимит хранится в памяти экземпляра функции; для жёсткой защиты — Vercel Firewall → Rate Limiting.

const WINDOW_MS = 60 * 1000;
const hits = new Map();

function extraOrigins() {
  return String(process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
}

function hostOf(url) {
  try { return new URL(url).host; } catch { return ""; }
}

function originAllowed(req) {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return !!origin && extraOrigins().includes(origin);
  if (origin) return hostOf(origin) === req.headers.get("host") || extraOrigins().includes(origin);
  return true; // без Origin (адресная строка, curl) — их ограничивает лимит
}

function clientIp(req) {
  return (String(req.headers.get("x-forwarded-for") || "").split(",")[0] || "unknown").trim();
}

/** JSON-ответ с заголовками по умолчанию, как у старых функций. */
export function json(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", ...headers },
  });
}

/**
 * Возвращает Response с ошибкой, если запрос нельзя выполнять, иначе null.
 * @param limit — сколько запросов в минуту разрешено с одного IP
 */
export function guard(req, name, limit) {
  if (!originAllowed(req)) return json({ error: "Запрос с чужого сайта отклонён" }, 403);

  const now = Date.now(), key = name + "|" + clientIp(req);
  let e = hits.get(key);
  if (!e || now - e.t > WINDOW_MS) e = { t: now, n: 0 };
  e.n++; hits.set(key, e);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.t > WINDOW_MS) hits.delete(k);
  if (e.n > limit) {
    return json({ error: "Слишком много запросов. Подождите минуту." }, 429,
      { "Retry-After": String(Math.ceil((WINDOW_MS - (now - e.t)) / 1000)) });
  }
  return null;
}
