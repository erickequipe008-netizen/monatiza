"use client";

import Link from "next/link";
import Cover from "@/components/escola/Cover";
import PaymentReturn from "@/components/escola/PaymentReturn";
import StudentCard, { cardGrid } from "@/components/escola/StudentCard";
import { nameOf, useStudent } from "@/components/escola/StudentShell";
import { primaryBtn } from "@/components/escola/AuthCard";
import { plural } from "@/lib/school";

export default function MeusCursosPage() {
  const { user, courses, plan, last } = useStudent();
  const mine = courses.filter((c) => c.open);
  const others = courses.filter((c) => !c.open);
  const resume = mine.find((c) => c.id === last && c.done < c.lessons) ?? mine.find((c) => c.done < c.lessons);
  const h2 = "text-[24px] font-bold tracking-[-0.02em] md:text-[28px]";

  return (
    <>
      <PaymentReturn />
      <h1 className="text-[32px] font-bold leading-tight tracking-[-0.03em] md:text-[44px]">Olá, {nameOf(user).split(" ")[0]}</h1>

      {plan.status === "past_due" && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-md bg-[#FFD84A] px-5 py-4 text-[16px]">
          <p>O pagamento do seu plano não foi aprovado.</p>
          <Link href="/aluno/conta" className="font-semibold underline underline-offset-4">Trocar cartão</Link>
        </div>
      )}

      {resume && (
        <Link href={`/aluno/curso/${resume.id}`} className="mt-8 grid grid-cols-[112px_1fr] items-center gap-5 rounded-lg bg-[#EDF2F0] p-4 md:grid-cols-[200px_1fr] md:gap-9 md:p-6">
          <Cover c={resume} />
          <div className="min-w-0">
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.02em] md:text-[32px]">{resume.title}</h2>
            <p className="mt-2 text-[15px] text-[#46534E]">
              {resume.done ? `${resume.done} de ${plural(resume.lessons, "aula", "aulas")}` : plural(resume.lessons, "aula", "aulas")}
            </p>
            <span className={`${primaryBtn} mt-4 max-md:h-10 max-md:px-4 max-md:text-[15px]`}>{resume.done ? "Continuar" : "Começar"}</span>
          </div>
        </Link>
      )}

      {mine.length > 0 ? (
        <section className="mt-12">
          <h2 className={h2}>Meus cursos</h2>
          <ul className={`mt-6 ${cardGrid}`}>
            {mine.map((c) => (
              <li key={c.id}><StudentCard c={c} /></li>
            ))}
          </ul>
        </section>
      ) : (
        !plan.active && plan.status !== "past_due" && (
          <section className="mt-8 rounded-lg bg-[#143D33] p-7 text-white md:p-10">
            <h2 className="max-w-[22ch] text-[26px] font-bold leading-[1.1] tracking-[-0.025em] md:text-[36px]">Escolha um plano para abrir as aulas</h2>
            <Link href="/aluno/assinar" className="mt-6 inline-flex h-12 items-center rounded-md bg-[#FFD84A] px-6 text-[16px] font-semibold text-[#14211D] hover:bg-white">
              Ver planos
            </Link>
          </section>
        )
      )}

      {others.length > 0 && (
        <section className="mt-14">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className={h2}>Outros cursos</h2>
            <Link href="/aluno/explorar" className="text-[15px] font-medium underline underline-offset-4">Ver todos</Link>
          </div>
          <ul className={`mt-6 ${cardGrid}`}>
            {others.slice(0, 4).map((c) => (
              <li key={c.id}><StudentCard c={c} /></li>
            ))}
          </ul>
        </section>
      )}
      {courses.length === 0 && <p className="mt-10 text-[17px] text-[#46534E]">Os primeiros cursos ainda não foram publicados.</p>}
    </>
  );
}
