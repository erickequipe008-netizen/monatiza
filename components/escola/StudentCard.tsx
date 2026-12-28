import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Cover from "@/components/escola/Cover";
import { brl, type StudentCourse } from "@/lib/school";

/** Como se consegue o curso: no plano, avulso ou os dois. */
export const priceOf = (c: StudentCourse) => [c.in_plan && "Incluído no plano", c.price_cents && (c.in_plan ? `ou ${brl(c.price_cents)}` : brl(c.price_cents))].filter(Boolean).join(" ");

export const cardGrid = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-[repeat(auto-fill,minmax(210px,230px))]";

/** Cartão de curso: capa inteira, categoria, nome e o botão. */
export default function CourseCard({ c }: { c: StudentCourse }) {
  const btn = "mt-auto flex h-9 w-full items-center justify-center gap-2 rounded-md text-[14.5px] font-semibold transition-colors";
  return (
    <Link href={`/aluno/curso/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#B9BDC1] bg-white">
      <Cover c={c} className="aspect-square w-full" />
      <span className="flex flex-1 flex-col p-3.5 sm:p-4">
        <span className="text-[14px] text-[#6B7075]">{c.category || "Curso online"}</span>
        <span className="mt-1 line-clamp-3 text-[16px] font-semibold leading-snug sm:text-[18px]">{c.title}</span>
        {c.open && (c.pct > 0 || c.complete) ? (
          <span className="mb-4 mt-3 flex items-center gap-2.5 text-[13px] text-[#5B6065]">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E7E7E4]"><span className="block h-full bg-[#0F0F0F]" style={{ width: `${c.pct}%` }} /></span>
            {c.pct}%
          </span>
        ) : !c.open && priceOf(c) ? (
          <span className="mb-4 mt-2 text-[14px] text-[#44484C]">{priceOf(c)}</span>
        ) : (
          <span className="h-4 shrink-0 sm:h-6" />
        )}
        {c.open ? <span className={`${btn} bg-[#0F0F0F] text-white group-hover:bg-[#33363A]`}>Acessar <ArrowUpRight size={17} /></span> : <span className={`${btn} border border-[#C9CCD0] group-hover:border-[#0F0F0F]`}>Ver mais<span className="-ml-1 hidden sm:inline">informações</span></span>}
      </span>
    </Link>
  );
}

export const CourseGrid = ({ list }: { list: StudentCourse[] }) => (
  <ul className={cardGrid}>{list.map((c) => <li key={c.id}><CourseCard c={c} /></li>)}</ul>
);
