import { useState } from "react";

/** Aulas concluídas em cada um dos últimos 7 dias. */
export default function WeekChart({ dates }: { dates: string[] }) {
  const [now] = useState(() => Date.now());
  const key = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now - (6 - i) * 864e5);
    return {
      name: d.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "America/Sao_Paulo" }).replace(".", ""),
      n: dates.filter((x) => key(new Date(x)) === key(d)).length,
    };
  });
  const top = Math.max(4, ...days.map((d) => d.n));
  const [L, R, T, B] = [26, 330, 30, 176];
  const pts = days.map((d, i) => ({ ...d, x: L + 12 + (i * (R - L - 24)) / 6, y: B - (d.n / top) * (B - T) }));
  // curva suave que nunca passa do valor de cada dia
  const line = pts.map((p, i) => (i ? `C${(pts[i - 1].x + p.x) / 2} ${pts[i - 1].y} ${(pts[i - 1].x + p.x) / 2} ${p.y} ${p.x} ${p.y}` : `M${p.x} ${p.y}`)).join("");
  const ticks = [...new Set([0, Math.round(top / 2), top])];
  return (
    <svg viewBox="0 0 340 206" className="w-full" role="img" aria-label={`Aulas concluídas por dia: ${days.map((d) => `${d.name} ${d.n}`).join(", ")}`}>
      {ticks.map((t) => {
        const y = B - (t / top) * (B - T);
        return (
          <g key={t}>
            <line x1={L} x2={R} y1={y} y2={y} stroke="#E1E3E1" />
            <text x={4} y={y + 4} fontSize="12" fill="#5F6368">{t}</text>
          </g>
        );
      })}
      <path d={line} fill="none" stroke="#0B57D0" strokeWidth="2.5" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="5" fill="#0B57D0" stroke="#fff" strokeWidth="2" />
          {p.n > 0 && <text x={p.x} y={p.y - 12} fontSize="13" fontWeight="700" textAnchor="middle">{p.n}</text>}
          <text x={p.x} y={199} fontSize="12" fill="#5F6368" textAnchor="middle">{p.name}</text>
        </g>
      ))}
    </svg>
  );
}
