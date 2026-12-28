"use client";

import Link from "next/link";
import Cover from "@/components/escola/Cover";
import TrialButton from "@/components/escola/TrialButton";
import { primaryBtn } from "@/components/escola/AuthCard";
import { cardGrid } from "@/components/escola/StudentCard";
import { useStudent } from "@/components/escola/StudentShell";
import { dateBR, plural, TRIAL_DAYS } from "@/lib/school";

/** Escolher o curso do teste grátis. */
export default function TestePage() {
  const { plan, courses } = useStudent();
  const list = courses.filter((c) => !c.open);
  if (!plan.canTrial) {
    const c = plan.trial?.active ? courses.find((x) => x.id === plan.trial!.course_id) : undefined;
    return (
      <>
        <h1 className="text-[24px]">{c ? "Seu teste grátis está ativo" : "Você já usou o teste grátis"}</h1>
        <p className="mb-6 mt-2 text-[16px] text-[#44484C]">{c ? `${c.title}, até ${dateBR(plan.trial!.until)}.` : "Ele vale uma vez por conta."}</p>
        <Link href={c ? `/aluno/curso/${c.id}` : plan.active ? "/aluno/cursos" : "/aluno/planos"} className={primaryBtn}>{c ? "Abrir curso" : plan.active ? "Ir para meus cursos" : "Ver planos"}</Link>
      </>
    );
  }
  return (
    <div className="max-w-[1120px]">
      <h1 className="text-[24px]">Escolha o curso do seu teste grátis</h1>
      <p className="mb-6 mt-2 text-[16px] text-[#44484C]">Um curso completo por {TRIAL_DAYS} dias, sem cartão. Os outros continuam fechados.</p>
      {list.length ? (
        <ul className={cardGrid}>
          {list.map((c) => (
            <li key={c.id} className="flex flex-col overflow-hidden rounded-xl border border-[#B9BDC1]">
              <Cover c={c} className="aspect-square w-full" />
              <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                <h2 className="text-[16px] font-semibold leading-snug sm:text-[18px]">{c.title}</h2>
                <p className="mt-1 text-[14px] text-[#5B6065]">{plural(c.lessons, "aula", "aulas")}</p>
                <Link href={`/aluno/curso/${c.id}`} className="mb-4 mt-2 text-[14px] underline underline-offset-4">Ver mais</Link>
                <div className="mt-auto"><TrialButton id={c.id} className={`${primaryBtn} !h-10 w-full !px-2 !text-[14.5px]`}>Testar este</TrialButton></div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[16px] text-[#5B6065]">Nenhum curso disponível para teste agora.</p>
      )}
    </div>
  );
}
