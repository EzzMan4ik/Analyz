"use client";

import { useEffect, useRef, useState } from "react";
import { isCs, isDota } from "@/lib/usage";

const METRICS = [
  { id: "kd", label: "K/D", game: "cs", get: (a) => parseFloat(a.kd) || 0 },
  { id: "adr", label: "ADR", game: "cs", get: (a) => parseFloat(a.adr) || 0 },
  { id: "gpm", label: "GPM", game: "dota", get: (a) => parseInt(a.gpm) || 0 },
];

/** График прогресса по последним 20 анализам (те же метрики, что на старом сайте). */
export default function ProgressChart({ analyses }) {
  const [metric, setMetric] = useState("kd");
  const canvas = useRef(null);
  const m = METRICS.find((x) => x.id === metric);
  const rows = analyses.filter(m.game === "cs" ? isCs : isDota).slice(0, 20).reverse();

  useEffect(() => {
    if (rows.length < 2 || !canvas.current) return;
    let chart, cancelled = false;
    import("chart.js/auto").then(({ default: Chart }) => {
      if (cancelled) return;
      chart = new Chart(canvas.current, {
        type: "line",
        data: {
          labels: rows.map((_, i) => "#" + (i + 1)),
          datasets: [{ label: m.label, data: rows.map(m.get), borderColor: "#8b5cf6", backgroundColor: "rgba(139,92,246,0.1)",
            borderWidth: 2.5, pointBackgroundColor: "#3d7bff", pointRadius: 4, fill: true, tension: 0.35 }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#9c97b8" } },
            y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#9c97b8" }, beginAtZero: metric !== "kd" },
          },
        },
      });
    });
    return () => { cancelled = true; chart?.destroy(); };
  }, [metric, rows.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex gap-2 mb-4" role="tablist" aria-label="Показатель">
        {METRICS.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={metric === x.id} onClick={() => setMetric(x.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold border ${metric === x.id ? "border-uv text-ink neon-ring" : "border-line text-dim hover:text-ink"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {rows.length < 2
        ? <p className="py-10 text-center text-dim">Сделайте хотя бы два анализа {m.game === "cs" ? "CS 2" : "Dota 2"}, чтобы увидеть прогресс.</p>
        : <div className="h-64"><canvas ref={canvas} aria-label={`График ${m.label} по последним анализам`} role="img" /></div>}
    </div>
  );
}
