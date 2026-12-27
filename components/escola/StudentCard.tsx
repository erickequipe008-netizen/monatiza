import Link from "next/link";
import { Check, Layers } from "lucide-react";
import { Thumb } from "@/components/escola/Cover";
import { brl, plural, type StudentCourse } from "@/lib/school";

export const pctOf = (c: StudentCourse) => (c.lessons ? Math.min(100, Math.round((c.done / c.lessons) * 100)) : 0);
export const courseHref = (c: StudentCourse) => (c.open || !c.slug ? `/aluno/curso/${c.id}` : `/escola/${c.slug}`);

/** Linha de curso: capa, nome, aulas, situação e botão. */
export default function CourseRow({ c }: { c: StudentCourse }) {
  const pct = pctOf(c);
  const state = c.open ? (pct === 100 ? "Concluído" : pct ? `${pct}%` : "") : c.in_plan ? "No plano" : c.price_cents ? brl(c.price_cents) : "";
  return (
    <Link
      href={courseHref(c)}
      className="group flex items-center gap-4 rounded-2xl bg-[#F4F4F6] p-2.5 pr-3 transition-colors hover:bg-[#EAEAEE] md:pr-4"
    >
      <Thumb c={c} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[16px] font-bold leading-snug">{c.title}</span>
        <span className="mt-0.5 block truncate text-[14px] text-[#66666E]">
          <span className="hidden md:inline">{c.category}</span>
          <span className="md:hidden">{plural(c.lessons, "aula", "aulas")}{!c.open && state ? `, ${state.toLowerCase().startsWith("r$") ? state : "no plano"}` : ""}</span>
        </span>
      </span>
      <span className="hidden w-[84px] items-center gap-2 text-[14px] md:flex">
        <Layers size={16} /> {plural(c.lessons, "aula", "aulas")}
      </span>
      <span className="hidden w-[98px] items-center gap-1.5 text-[14px] md:flex">
        {pct === 100 && <Check size={16} strokeWidth={3} />} {state}
      </span>
      <span className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-black px-4 text-[14px] font-semibold text-white md:w-[124px]">
        {c.open ? (pct && pct < 100 ? "Continuar" : "Abrir") : <>Ver<span className="hidden md:inline">&nbsp;curso</span></>}
      </span>
    </Link>
  );
}

/** Anel de progresso. */
export function Ring({ pct, size = 52 }: { pct: number; size?: number }) {
  const r = 21;
  const len = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center text-[12px] font-semibold" style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" stroke="#DCDCE2" strokeWidth="3.5" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#000" strokeWidth="3.5" strokeLinecap={pct ? "round" : "butt"} strokeDasharray={`${(len * pct) / 100} ${len}`} />
      </svg>
      {pct}%
    </span>
  );
}
