"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import Plans from "@/components/escola/Plans";
import { primaryBtn } from "@/components/escola/AuthCard";
import { CourseGrid } from "@/components/escola/StudentCard";
import { useStudent } from "@/components/escola/StudentShell";
import { brl, dateBR, SCHOOL_PLANS } from "@/lib/school";
import { SUPPORT_EMAIL } from "@/lib/support";

const FAQ = [
  ["O que está incluído no plano?", "Todos os cursos marcados como parte do plano, inclusive os que forem publicados enquanto ele estiver ativo. Alguns cursos são vendidos à parte, com o preço na página de cada um."],
  ["Qual a diferença entre o mensal e o anual?", `As aulas são as mesmas. O mensal cobra ${brl(SCHOOL_PLANS.mensal.charge)} no cartão todo mês. O anual é um pagamento de ${brl(SCHOOL_PLANS.anual.charge)}, no cartão ou no Pix, vale 12 meses e não renova sozinho.`],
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
            {plan.until && <span className="text-[14px] text-[#5B6065]">{plan.plan === "anual" || plan.canceling ? "Vale até" : "Próxima cobrança em"} {dateBR(plan.until)}</span>}
          </p>
          {plan.plan === "mensal" ? <Link href="/aluno/assinar?plano=anual" className={primaryBtn}>Mudar para o anual</Link> : <Link href="/aluno/conta" className="text-[15px] font-semibold underline underline-offset-4">Ver minha conta</Link>}
        </div>
      ) : (
        <Plans />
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
