/** Карточка показателя: подпись, значение и (по желанию) пояснение зелёным/красным. */
export default function Metric({ label, value, sub, tone }) {
  return (
    <div className="rounded-xl border border-line bg-panel-2 p-4 text-center">
      <p className="text-xs text-dim">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold">{value}</p>
      {sub && <p className={`mt-1 text-xs ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : "text-dim"}`}>{sub}</p>}
    </div>
  );
}
