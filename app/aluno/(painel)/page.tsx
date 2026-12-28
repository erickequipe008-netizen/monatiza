"use client";

import Image from "next/image";
import Link from "next/link";
import PaymentReturn from "@/components/escola/PaymentReturn";
import { CourseGrid } from "@/components/escola/StudentCard";
import { primaryBtn } from "@/components/escola/AuthCard";
import { dateBR, TRIAL_DAYS } from "@/lib/school";
import { useStudent } from "@/components/escola/StudentShell";

export default function InicioPage() {
  const { courses, plan, last } = useStudent();
  // o último aberto primeiro, depois os em andamento
  const mine = courses.filter((c) => c.open).sort((a, b) => Number(b.id === last) - Number(a.id === last) || Number(b.pct > 0 && !b.complete) - Number(a.pct > 0 && !a.complete));
  const others = courses.filter((c) => !c.open);
  return (
    <div className="max-w-[1120px]">
      <PaymentReturn />
      <h1 className="sr-only">Início</h1>
      {plan.status === "past_due" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#0F0F0F] px-5 py-4 text-[15px] text-white">
          <p>O pagamento do seu plano não foi aprovado.</p>
          <Link href="/aluno/conta" className="font-semibold underline underline-offset-4">Trocar cartão</Link>
        </div>
      )}
      {(plan.trial || (plan.canTrial && others.length > 0)) && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F5F5F4] p-5">
          <p className="text-[16px]">
            {plan.trial ? (plan.trial.active ? `Teste grátis até ${dateBR(plan.trial.until)}` : "Seu teste grátis terminou. Seu progresso está salvo.") : `Assista a um curso grátis por ${TRIAL_DAYS} dias, sem cartão`}
          </p>
          <Link href={plan.trial ? "/aluno/planos" : "/aluno/teste"} className={`${primaryBtn} !h-11 !text-[15px]`}>{plan.trial ? "Ver planos" : "Começar teste grátis"}</Link>
        </div>
      )}
      {mine.length > 0 && <CourseGrid list={mine.slice(0, 8)} />}
      <Link href="/aluno/explorar" className={`relative isolate flex min-h-[132px] items-center overflow-hidden rounded-md bg-[#0F0F0F] px-6 text-white md:px-10 ${mine.length ? "mt-8" : ""}`}>
        <Image src="/escola/grupo.jpg" alt="" fill sizes="1100px" className="-z-10 object-cover object-[50%_35%] opacity-70 [mask-image:linear-gradient(to_right,transparent_25%,#000)]" />
        <span className="max-w-[24ch] text-[19px] leading-snug md:max-w-none md:text-[22px]">
          {mine.length ? "Continue evoluindo." : "Escolha seu primeiro curso."} <b className="font-semibold underline underline-offset-4">Explorar cursos</b>
        </span>
      </Link>
      {others.length > 0 && (
        <>
          <h2 className="mb-4 mt-9 text-[20px]">Outros cursos</h2>
          <CourseGrid list={others.slice(0, 8)} />
        </>
      )}
    </div>
  );
}
