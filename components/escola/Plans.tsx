"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { useStudent } from "@/components/escola/StudentShell";
import { brl, SCHOOL_PLANS, TRIAL_DAYS, type PlanKey } from "@/lib/school";

const { anual } = SCHOOL_PLANS;
const COMMON = ["Todos os cursos incluídos no plano", "Materiais para baixar", "Cursos novos assim que são publicados"];
const DETAILS: Record<PlanKey, { note: string; lines: string[] }> = {
  anual: {
    note: `Pagamento único de ${brl(anual.charge)}`,
    lines: ["12 meses de acesso, sem renovação automática", "Pague com cartão ou Pix"],
  },
  mensal: { note: "Cobrado todo mês, no cartão ou por Pix Automático.", lines: ["Cancele quando quiser, no seu painel", "Acesso até o fim do período pago"] },
};

/** Planos, dentro do painel. Um cartão só: a pessoa alterna entre anual e mensal. */
export default function Plans() {
  const [plan, setPlan] = useState<PlanKey>("anual");
  const { canTrial } = useStudent().plan;
  const d = DETAILS[plan];
  const free = plan === "mensal" && canTrial;
  return (
    <div className="grid overflow-hidden rounded-xl border border-[#C9CCD0] md:grid-cols-[1fr_1.1fr]">
      <div className="relative min-h-[200px]">
        <Image src="/escola/estudo.jpg" alt="Pessoas estudando juntas em volta de uma mesa" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col p-6 md:p-9">
        <div role="radiogroup" aria-label="Plano" className="relative inline-grid grid-cols-2 self-start rounded-md bg-[#F2F2F0] p-1 text-[15px] font-medium">
          <span aria-hidden className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded bg-[#1F1F1F] transition-transform duration-300 motion-reduce:transition-none ${plan === "mensal" ? "translate-x-full" : ""}`} />
          {(["anual", "mensal"] as const).map((k) => (
            <button key={k} role="radio" aria-checked={plan === k} onClick={() => setPlan(k)} className={`relative h-10 px-6 transition-colors duration-300 ${plan === k ? "text-white" : ""}`}>
              {SCHOOL_PLANS[k].name}
            </button>
          ))}
        </div>
        <p className="mt-7 flex flex-wrap items-baseline gap-x-2.5" aria-live="polite">
          <span className="esc-display text-[44px] md:text-[52px]">{brl(SCHOOL_PLANS[plan].perMonth)}</span>
          <span className="text-[17px]">por mês</span>
        </p>
        <p className="mt-2 text-[14px] text-[#5B6065]">{free ? `Depois de ${TRIAL_DAYS} dias grátis, no cartão ou por Pix Automático` : d.note}</p>
        <ul className="mb-8 mt-6 space-y-3 text-[16px]">
          {[...COMMON, ...d.lines].map((l) => (
            <li key={l} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-[#0F0F0F]" /> {l}</li>
          ))}
        </ul>
        <Link href={`/aluno/assinar?plano=${plan}`} className="mt-auto inline-flex h-12 items-center justify-center rounded-md bg-[#1F1F1F] text-[16px] font-semibold text-white transition-colors hover:bg-[#33363A]">
          {free ? `Começar ${TRIAL_DAYS} dias grátis` : `Assinar ${plan}`}
        </Link>
      </div>
    </div>
  );
}
