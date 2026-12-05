import { createClient } from "@supabase/supabase-js";

// Публичный (anon) ключ: он и так виден в браузере, доступ ограничивают правила RLS в базе.
const DIRECT = "https://nkzxnjixxcuxyziprbdg.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5renhuaml4eGN1eHl6aXByYmRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg4OTc4NTksImV4cCI6MjEwNDQ3Mzg1OX0.eBSjZR7huEnQMRqhpu2vuBIpLK5yOm1tmpVzg6NhHB8";

let client = null;

/** Клиент базы (только в браузере). На своём домене база идёт через /sb — для тех, у кого supabase.co недоступен. */
export function supabase() {
  if (client) return client;
  const h = window.location.hostname;
  const url = /^(localhost|127\.0\.0\.1)$/.test(h) || /\.vercel\.app$/.test(h) ? DIRECT : window.location.origin + "/sb";
  client = createClient(url, ANON_KEY);
  return client;
}
