"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const AuthContext = createContext({ user: null, loading: true });
export const useAuth = () => useContext(AuthContext);

// Понятные сообщения вместо английских ошибок Supabase (из legacy authErr)
export function authErr(err) {
  const m = String(err?.message || err || "");
  if (/Invalid login credentials/i.test(m)) return "Неверный email или пароль";
  if (/Email not confirmed/i.test(m)) return "Подтвердите email по ссылке из письма и войдите снова";
  if (/already registered|already been registered/i.test(m)) return "Этот email уже зарегистрирован";
  if (/rate limit|too many/i.test(m)) return "Слишком много попыток. Подождите немного и повторите";
  if (/Password should/i.test(m)) return "Пароль слишком простой. Используйте не меньше 8 символов";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Нет связи с сервером. Проверьте интернет";
  return "Ошибка: " + m;
}

async function loadProfile(session) {
  if (!session) return null;
  const r = await supabase().from("profiles").select("login,plan").eq("id", session.user.id).maybeSingle();
  if (r.error || !r.data) return null;
  return { id: session.user.id, email: session.user.email, login: r.data.login, plan: r.data.plan || "free" };
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const sb = supabase();
    sb.auth.getSession().then(async ({ data }) => {
      const u = await loadProfile(data.session).catch(() => null);
      if (alive) { setUser(u); setLoading(false); }
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") setUser(null);
      // загрузку профиля выносим из колбэка: Supabase не советует ждать запросы внутри него
      else if (event === "SIGNED_IN" || event === "USER_UPDATED")
        setTimeout(() => loadProfile(session).then((u) => alive && setUser(u)).catch(() => {}), 0);
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const r = await supabase().auth.signInWithPassword({ email, password });
    if (r.error) throw r.error;
    const u = await loadProfile(r.data.session);
    if (!u) { await supabase().auth.signOut(); throw new Error("Профиль не найден. Зарегистрируйтесь заново"); }
    setUser(u);
    return u;
  }, []);

  /** Возвращает пользователя, если вход сразу выполнен, или null, если нужно подтвердить email. */
  const signUp = useCallback(async (email, password, login) => {
    const av = await supabase().rpc("login_available", { p_login: login });
    if (av.error) throw av.error;
    if (!av.data) throw new Error("Логин занят");
    const r = await supabase().auth.signUp({ email, password, options: { data: { login } } });
    if (r.error) throw r.error;
    const u = r.data.session ? await loadProfile(r.data.session) : null;
    if (u) setUser(u);
    return u;
  }, []);

  const signOut = useCallback(async () => { await supabase().auth.signOut(); setUser(null); }, []);

  return <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>{children}</AuthContext.Provider>;
}
