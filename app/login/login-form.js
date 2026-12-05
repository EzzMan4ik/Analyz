"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, authErr } from "@/components/auth-provider";

const field = "w-full rounded-xl border border-line bg-panel-2 px-4 py-3 text-ink placeholder:text-dim/70 focus:border-uv focus:outline-none";
const label = "block text-sm text-dim mb-1.5";

export default function LoginForm() {
  const { user, loading, signIn, signUp } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [f, setF] = useState({ email: "", login: "", password: "", confirm: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  // уже вошли — сразу в кабинет (или туда, откуда пришли: /login?next=/dota)
  useEffect(() => {
    if (!loading && user) {
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");
    }
  }, [loading, user, router]);

  async function submit(e) {
    e.preventDefault();
    setError(""); setNotice("");
    const email = f.email.trim().toLowerCase(), login = f.login.trim().toLowerCase();
    if (mode === "login") {
      if (!email || !f.password) return setError("Введите email и пароль");
    } else {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setError("Введите корректный email");
      if (!/^[a-z0-9_.-]{3,24}$/.test(login)) return setError("Логин: 3–24 символа, латиница, цифры и _ . -");
      if (f.password.length < 8) return setError("Пароль не короче 8 символов");
      if (f.password !== f.confirm) return setError("Пароли не совпадают");
    }
    setBusy(true);
    try {
      if (mode === "login") await signIn(email, f.password);
      else {
        const u = await signUp(email, f.password, login);
        if (!u) {
          setNotice("Аккаунт создан. Если пришло письмо — подтвердите email, затем войдите.");
          setMode("login"); setF({ email, login: "", password: "", confirm: "" });
        }
      }
    } catch (err) {
      setError(err?.message === "Логин занят" || err?.message?.startsWith("Профиль") ? err.message : authErr(err));
    } finally { setBusy(false); }
  }

  const isLogin = mode === "login";
  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 sm:p-8">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-panel-2 p-1 mb-6" role="tablist">
        {[["login", "Вход"], ["register", "Регистрация"]].map(([m, t]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m}
            onClick={() => { setMode(m); setError(""); setNotice(""); }}
            className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? "bg-panel text-ink neon-ring" : "text-dim hover:text-ink"}`}>
            {t}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" autoComplete="email" placeholder="you@example.com" className={field} value={f.email} onChange={set("email")} />
        </div>
        {!isLogin && (
          <div>
            <label htmlFor="login" className={label}>Логин</label>
            <input id="login" autoComplete="username" placeholder="Латиница, 3–24 символа" className={field} value={f.login} onChange={set("login")} />
          </div>
        )}
        <div>
          <label htmlFor="password" className={label}>Пароль</label>
          <input id="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"}
            placeholder={isLogin ? "Ваш пароль" : "Не короче 8 символов"} className={field} value={f.password} onChange={set("password")} />
        </div>
        {!isLogin && (
          <div>
            <label htmlFor="confirm" className={label}>Повторите пароль</label>
            <input id="confirm" type="password" autoComplete="new-password" className={field} value={f.confirm} onChange={set("confirm")} />
          </div>
        )}

        {error && <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-good/40 bg-good/10 px-4 py-3 text-sm text-good">{notice}</p>}

        <button type="submit" disabled={busy}
          className="w-full rounded-xl py-3 font-semibold text-white bg-gradient-to-br from-[#7c3aed] to-volt hover:neon-ring disabled:opacity-60">
          {busy ? "Подождите…" : isLogin ? "Войти" : "Создать аккаунт"}
        </button>
      </form>
    </div>
  );
}
