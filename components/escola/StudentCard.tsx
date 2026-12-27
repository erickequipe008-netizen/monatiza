import Link from "next/link";
import Cover from "@/components/escola/Cover";
import { brl, plural, type StudentCourse } from "@/lib/school";

export default function StudentCard({ c }: { c: StudentCourse }) {
  const pct = c.lessons ? Math.min(100, Math.round((c.done / c.lessons) * 100)) : 0;
  return (
    <Link href={c.open || !c.slug ? `/aluno/curso/${c.id}` : `/escola/${c.slug}`} className="group block">
      <Cover c={c} />
      <h3 className="mt-3 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{c.title}</h3>
      {c.open ? (
        <>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#DDE6E2]">
            <div className="h-full bg-[#143D33]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1.5 text-[14px] text-[#5E6B66]">
            {pct === 100 ? "Concluído" : c.done ? `${c.done} de ${plural(c.lessons, "aula", "aulas")}` : plural(c.lessons, "aula", "aulas")}
          </p>
        </>
      ) : (
        <p className="mt-1 text-[14px] text-[#5E6B66]">
          {c.in_plan ? (c.price_cents ? `No plano ou por ${brl(c.price_cents)}` : "Incluído no plano") : c.price_cents ? brl(c.price_cents) : ""}
        </p>
      )}
    </Link>
  );
}

export const cardGrid = "grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6";
