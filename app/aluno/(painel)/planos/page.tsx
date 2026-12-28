"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import Plans from "@/components/escola/Plans";
import { primaryBtn } from "@/components/escola/AuthCard";
import { CourseGrid } from "@/components/escola/StudentCard";
import { useStudent } from "@/components/escola/StudentShell";
import { brl, dateBR, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";
import { SUPPORT_EMAIL } from "@/lib/support";

const FAQ = [
  ["Como funcionam os dias grátis?", `Você assina o mensal com cartão ou Pix Automático e assiste por ${TRIAL_DAYS} dias sem pagar. Depois, a mensalidade de ${brl(SCHOOL_PLANS.mensal.charge)} é cobrada na forma escolhida. No Pix Automático, você autoriza uma vez no app do banco. Se cancelar antes do fim desse prazo, nada é cobrado. Vale uma vez por conta.`],
  ["O que está incluído no plano?", "Todos os cursos marcados como parte do plano, inclusive os que forem publicados enquanto ele estiver ativo. Alguns cursos são vendidos à parte, com o preço na página de cada um."],
  ["Qual a diferença entre o mensal e o anual?", `As aulas são as mesmas. O mensal cobra ${brl(SCHOOL_PLANS.mensal.charge)} todo mês, no cartão ou por Pix Automático. O anual sai por ${brl(SCHOOL_PLANS.anual.perMonth)} por mês, pago de uma vez (${brl(SCHOOL_PLANS.anual.charge)}) no cartão ou no Pix. Vale 12 meses e não renova sozinho.`],
  ["Como cancelo o plano mensal?", "Em Minha conta. Você continua com acesso até o fim do período que já pagou e não é cobrado de novo."],
  ["E se eu me arrepender da compra?", `Você tem 7 dias após o pagamento para desistir e receber o valor de volta. Escreva para ${SUPPORT_EMAIL} com o e-mail da sua conta.`],
];

export default function PlanosPage() {
  const { plan, courses } = useStudent();
  const single = courses.filter((c) => !c.open && c.price_cents);
  return (
    <div className="max-w-[1120px]">
      <h1 className="mb-5 text-[24px]">Planos e preços</h1>
      {plan.active ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C9CCD0] p-5">
          <p className="text-[16px]">
            <span className="block font-semibold">Seu plano {plan.plan} está ativo</span>
            {plan.until && <span className="text-[14px] text-[#5B6065]">{plan.plan === "anual" || plan.canceling ? "Vale até" : plan.trial ? "Dias grátis. Primeira cobrança em" : "Próxima cobrança em"} {dateBR(plan.until)}</span>}
          </p>
          {plan.plan === "mensal" ? <Link href="/aluno/assinar?plano=anual" className={primaryBtn}>Mudar para o anual</Link> : <Link href="/aluno/conta" className="text-[15px] font-semibold underline underline-offset-4">Ver minha conta</Link>}
        </div>
      ) : (
        <>
          {plan.canTrial && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#0F0F0F] p-5 text-white md:px-7">
              <p><span className="block text-[19px] font-semibold">{TRIAL_DAYS} dias grátis</span><span className="text-[15px] text-white/75">No plano mensal. Depois, {brl(SCHOOL_PLANS.mensal.charge)} por mês, no cartão ou por Pix Automático.</span></p>
              <Link href="/aluno/assinar?plano=mensal" className="inline-flex h-12 items-center justify-center rounded-md bg-white px-6 text-[16px] font-semibold text-[#0F0F0F] hover:bg-[#E7E7E4]">Começar grátis</Link>
            </div>
          )}
          <Plans />
        </>
      )}
      {single.length > 0 && (
        <>
          <h2 className="mb-4 mt-10 text-[20px]">Cursos avulsos</h2>
          <CourseGrid list={single} />
        </>
      )}
      <h2 className="mb-2 mt-10 text-[20px]">Perguntas frequentes</h2>
      <div className="max-w-[820px]">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group border-b border-[#E3E5E7]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[16px] font-medium [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown size={19} className="shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="max-w-[66ch] pb-5 text-[15px] leading-relaxed text-[#44484C]">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
