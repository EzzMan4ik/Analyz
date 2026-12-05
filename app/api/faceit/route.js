import { guard, json } from "@/lib/guard";

// Разрешены только нужные сайту GET-запросы к FACEIT, иначе прокси можно
// использовать как открытый доступ к API по вашему ключу.
const ALLOWED = [
  /^matches\/[A-Za-z0-9-]{1,64}(\/stats)?$/,
  /^players(\/[A-Za-z0-9-]{1,64}(\/(stats\/cs2|games\/cs2\/stats|history))?)?$/,
  /^search\/players$/,
];

export async function GET(req) {
  const blocked = guard(req, "faceit", 40);
  if (blocked) return blocked;

  const key = process.env.FACEIT_API_KEY;
  if (!key) return json({ error: "FACEIT_API_KEY не настроен в Vercel Environment Variables" }, 500);

  const q = req.nextUrl.searchParams;
  const path = q.get("path") || "";
  if (!ALLOWED.some((re) => re.test(path))) return json({ error: "Недопустимый путь запроса" }, 400);

  // Дальше передаём только безопасные числовые параметры (сайт использует limit/offset)
  const params = new URLSearchParams();
  for (const k of ["limit", "offset"]) {
    const v = q.get(k);
    if (v != null && /^\d{1,3}$/.test(v)) params.set(k, v);
  }
  const qs = params.toString();

  try {
    const r = await fetch(`https://open.faceit.com/data/v4/${path}${qs ? "?" + qs : ""}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    });
    return json(await r.json(), r.status);
  } catch (err) {
    console.error("faceit proxy error:", err && err.message);
    return json({ error: "FACEIT не отвечает. Попробуйте позже." }, 502);
  }
}
