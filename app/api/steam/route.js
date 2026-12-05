// Steam Web API: поиск профиля по имени и статистика CS 2.
// Нужна переменная окружения STEAM_API_KEY (бесплатно: https://steamcommunity.com/dev/apikey)
import { guard, json } from "@/lib/guard";

const STEAM = "https://api.steampowered.com";

export async function GET(req) {
  const blocked = guard(req, "steam", 20);
  if (blocked) return blocked;

  const key = process.env.STEAM_API_KEY;
  if (!key) return json({ error: "STEAM_API_KEY не настроен в Vercel Environment Variables" }, 500);

  const q = req.nextUrl.searchParams;
  const action = q.get("action"), vanity = q.get("vanity"), steamid = q.get("steamid");

  try {
    // Имя из ссылки steamcommunity.com/id/<имя> → SteamID64
    if (action === "resolve") {
      if (!vanity || !/^[A-Za-z0-9_-]{2,32}$/.test(vanity)) return json({ error: "Некорректное имя профиля" }, 400);
      const j = await fetch(`${STEAM}/ISteamUser/ResolveVanityURL/v1/?key=${key}&vanityurl=${encodeURIComponent(vanity)}`).then((r) => r.json());
      if (j.response && j.response.success === 1) {
        return json({ steamid: j.response.steamid }, 200, { "Cache-Control": "s-maxage=3600, stale-while-revalidate=86400" });
      }
      return json({ error: "Профиль не найден" }, 404);
    }

    // Статистика CS 2 (appid 730)
    if (action === "cs2") {
      if (!/^\d{17}$/.test(steamid || "")) return json({ error: "Некорректный SteamID64" }, 400);

      const summaryP = fetch(`${STEAM}/ISteamUser/GetPlayerSummaries/v2/?key=${key}&steamids=${steamid}`)
        .then((r) => r.json()).catch(() => null);
      const statsP = fetch(`${STEAM}/ISteamUserStats/GetUserStatsForGame/v2/?appid=730&key=${key}&steamid=${steamid}`)
        .then(async (r) => ({ status: r.status, json: r.ok ? await r.json() : null }))
        .catch(() => ({ status: 0, json: null }));
      const input = encodeURIComponent(JSON.stringify({ steamid, include_played_free_games: true, appids_filter: [730] }));
      const ownedP = fetch(`${STEAM}/IPlayerService/GetOwnedGames/v1/?key=${key}&input_json=${input}`)
        .then((r) => r.json()).catch(() => null);

      const [summary, stats, owned] = await Promise.all([summaryP, statsP, ownedP]);
      const profile = summary?.response?.players?.[0];
      if (!profile) return json({ error: "Профиль Steam не найден" }, 404);

      let statsMap = null, statsError = null;
      if (Array.isArray(stats.json?.playerstats?.stats)) {
        statsMap = {};
        for (const s of stats.json.playerstats.stats) statsMap[s.name] = s.value;
      } else {
        statsError = (stats.status === 403 || stats.status === 500 || profile.communityvisibilitystate !== 3) ? "private" : "empty";
      }

      const game = owned?.response?.games?.[0];
      return json({
        profile: {
          personaname: profile.personaname,
          avatarmedium: profile.avatarmedium,
          profileurl: profile.profileurl,
          communityvisibilitystate: profile.communityvisibilitystate,
        },
        stats: statsMap,
        statsError,
        playtime: game ? { forever: game.playtime_forever || 0, twoWeeks: game.playtime_2weeks || 0 } : {},
      }, 200, { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" });
    }

    return json({ error: "Неизвестное действие" }, 400);
  } catch (e) {
    console.error("steam api error:", e && e.message);
    return json({ error: "Ошибка сервера Steam. Попробуйте позже." }, 500);
  }
}
