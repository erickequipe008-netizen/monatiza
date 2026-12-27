import { themeColor } from "@/lib/school";

// Arte de cada tema, desenhada por regra. A mesma semente dá sempre o mesmo desenho.
const W = 400;
const H = 400;

function random(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Negócios: colunas que crescem, com uma em destaque. */
function Columns({ seed, ink, spot }: Draw) {
  const rnd = random(seed);
  const n = 8;
  const w = W / n;
  const hot = 3 + Math.floor(rnd() * 5);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const h = 44 + (i / (n - 1)) * 145 + (rnd() - 0.5) * 60;
        const y = H - h;
        return <path key={i} d={`M${i * w} ${H}V${r1(y + w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${H}Z`} fill={i === hot ? spot : ink} />;
      })}
    </>
  );
}

/** Inteligência Artificial: campo de pontos em ondas. */
function Dots({ seed, ink, spot }: Draw) {
  const rnd = random(seed);
  const n = 12;
  const s = W / n;
  const [cx, cy, f, ph] = [rnd() * n, rnd() * n, 0.55 + rnd() * 0.5, rnd() * 6];
  return (
    <>
      {Array.from({ length: n * n }, (_, k) => {
        const x = k % n;
        const y = Math.floor(k / n);
        const v = (Math.sin(Math.hypot(x - cx, y - cy) * f + ph) + 1) / 2;
        return <circle key={k} cx={r1((x + 0.5) * s)} cy={r1((y + 0.5) * s)} r={r1(2 + v * v * s * 0.47)} fill={v > 0.985 ? spot : ink} />;
      })}
    </>
  );
}

/** Tecnologia: circuito feito de peças que sempre se encaixam. */
function Circuit({ seed, ink }: Draw) {
  const rnd = random(seed);
  const n = 5;
  const s = W / n;
  return (
    <>
      {Array.from({ length: n * n }, (_, k) => {
        const x = (k % n) * s;
        const y = Math.floor(k / n) * s;
        const flip = rnd() > 0.5;
        const arcs = [s * 0.25, s * 0.5, s * 0.75].flatMap((q) =>
          flip
            ? [`M${x + q} ${y}A${q} ${q} 0 0 1 ${x} ${y + q}`, `M${x + s - q} ${y + s}A${q} ${q} 0 0 1 ${x + s} ${y + s - q}`]
            : [`M${x + s - q} ${y}A${q} ${q} 0 0 0 ${x + s} ${y + q}`, `M${x + q} ${y + s}A${q} ${q} 0 0 0 ${x} ${y + s - q}`]
        );
        return <path key={k} d={arcs.join("")} fill="none" stroke={ink} strokeWidth={s * 0.115} />;
      })}
    </>
  );
}

/** Saúde: linhas de pulso que batem em pontos diferentes. */
function Pulse({ seed, ink, spot }: Draw) {
  const rnd = random(seed);
  const n = 11;
  const c = 130 + rnd() * 140;
  const hot = Math.floor(n / 2);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const y0 = 34 + (i * (H - 40)) / (n - 1);
        const at = c + Math.sin(i * 0.9 + rnd()) * 46;
        const amp = 26 + rnd() * 52;
        let d = "";
        for (let x = -10; x <= W + 10; x += 6) {
          const t = (x - at) / 34;
          d += `${d ? "L" : "M"}${x} ${r1(y0 - amp * Math.exp(-t * t) * Math.cos(t * 2.6))}`;
        }
        return <path key={i} d={d} fill="none" stroke={i === hot ? spot : ink} strokeWidth={13} strokeLinejoin="round" />;
      })}
    </>
  );
}

type Draw = { seed: number; ink: string; spot: string };
const ART: Record<string, (p: Draw) => React.ReactNode> = {
  "Negócios": Columns,
  "Inteligência Artificial": Dots,
  "Tecnologia": Circuit,
  "Saúde": Pulse,
};

export default function ThemeArt({ theme, seed = 1, className = "" }: { theme?: string | null; seed?: number; className?: string }) {
  const { ink, spot } = themeColor(theme);
  const Art = ART[theme || ""] ?? Columns;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden className={className}>
      <Art seed={seed} ink={ink} spot={spot} />
    </svg>
  );
}
