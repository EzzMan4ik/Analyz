import LoginForm from "./login-form";

export const metadata = { title: "Вход" };

export default function Page() {
  return (
    <section className="grid gap-10 lg:grid-cols-2 lg:items-center py-4">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Вход в GamerAnalyzer</h1>
        <p className="mt-4 text-dim leading-relaxed max-w-md">
          Тот же аккаунт, что на текущем сайте. Бесплатно — 3 разбора Dota 2 и 3 разбора CS 2 в день, история и прогресс сохраняются.
        </p>
      </div>
      <LoginForm />
    </section>
  );
}
