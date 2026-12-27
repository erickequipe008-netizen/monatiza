import Link from "next/link";
import { Check, Layers } from "lucide-react";
import { Thumb } from "@/components/escola/Cover";
import { plural, type StudentCourse } from "@/lib/school";

export const pctOf = (c: StudentCourse) => (c.lessons ? Math.min(100, Math.round((c.done / c.lessons) * 100)) : 0);
export const courseHref = (c: StudentCourse) => (c.open || !c.slug ? `/aluno/curso/${c.id}` : `/escola/${c.slug}`);

/** Linha de curso: capa, nome, aulas, situação e botão. */
export default function CourseRow({ c }: { c: StudentCourse }) {
  const pct = pctOf(c);
  const state = c.open ? (pct === 100 ? "Concluído" : pct ? `${pct}%` : "") : "";
  return (
    <Link
      href={courseHref(c)}
      className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-[#F0F4F9]"
    >
      <Thumb c={c} className="h-11 w-11" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[14.5px] font-medium leading-snug">{c.title}</span>
        <span className="mt-0.5 block truncate text-[13px] text-[#5F6368]">
          <span className="hidden md:inline">{c.category}</span>
          <span className="md:hidden">{plural(c.lessons, "aula", "aulas")}{pct && pct < 100 ? `, ${pct}%` : ""}</span>
        </span>
      </span>
      <span className="hidden w-[78px] items-center gap-1.5 text-[13px] text-[#5F6368] md:flex">
        <Layers size={14} /> {plural(c.lessons, "aula", "aulas")}
      </span>
      <span className="hidden w-[90px] items-center gap-1.5 text-[13px] md:flex">
        {pct === 100 && <Check size={14} strokeWidth={3} />} {state}
      </span>
      <span className={`inline-flex h-8 w-[84px] shrink-0 items-center justify-center rounded-full text-[13px] font-medium ${c.open ? "bg-[#1F1F1F] text-white" : "bg-[#F0F4F9] group-hover:bg-white"}`}>
        {c.open ? (pct && pct < 100 ? "Continuar" : "Abrir") : "Conhecer"}
      </span>
    </Link>
  );
}

/** Anel de progresso. */
export function Ring({ pct, size = 42 }: { pct: number; size?: number }) {
  const r = 21;
  const len = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center text-[11px] font-semibold" style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" stroke="#E1E3E1" strokeWidth="3.5" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#0B57D0" strokeWidth="3.5" strokeLinecap={pct ? "round" : "butt"} strokeDasharray={`${(len * pct) / 100} ${len}`} />
      </svg>
      {pct}%
    </span>
  );
}
