"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { brl, SCHOOL_PLANS, type PlanKey } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;
const COMMON = ["Todos os cursos incluídos no plano", "Material em PDF para baixar", "Cursos novos assim que são publicados"];
const DETAILS: Record<PlanKey, { note: string; lines: string[] }> = {
  anual: {
    note: `${brl(anual.charge)} em um pagamento. Você economiza ${brl(mensal.charge * 12 - anual.charge)} no ano.`,
    lines: ["12 meses de acesso, sem renovação automática", "Pague com cartão ou Pix"],
  },
  mensal: { note: "Cobrado no cartão todo mês.", lines: ["Cancele quando quiser, no seu painel", "Acesso até o fim do período pago"] },
};

/** Um cartão só: a pessoa alterna entre anual e mensal. */
export default function Plans() {
  const [plan, setPlan] = useState<PlanKey>("anual");
  const d = DETAILS[plan];
  return (
    <div className="grid overflow-hidden rounded-[32px] bg-[#F0F4F9] md:grid-cols-[1fr_1.1fr]">
      <div className="relative min-h-[240px] md:min-h-[580px]">
        <Image src="/escola/estudo.jpg" alt="Pessoas estudando juntas em volta de uma mesa" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col p-7 md:p-14">
        <div role="radiogroup" aria-label="Plano" className="relative inline-grid grid-cols-2 self-start rounded-full bg-white p-1 text-[15px] font-medium">
          <span aria-hidden className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#1F1F1F] transition-transform duration-300 motion-reduce:transition-none ${plan === "mensal" ? "translate-x-full" : ""}`} />
          {(["anual", "mensal"] as const).map((k) => (
            <button key={k} role="radio" aria-checked={plan === k} onClick={() => setPlan(k)} className={`relative h-10 px-6 transition-colors duration-300 ${plan === k ? "text-white" : ""}`}>
              {SCHOOL_PLANS[k].name}
            </button>
          ))}
        </div>
        <p className="mt-9 flex flex-wrap items-baseline gap-x-2.5" aria-live="polite">
          <span className="esc-display text-[56px] md:text-[80px]">{brl(SCHOOL_PLANS[plan].perMonth)}</span>
          <span className="text-[17px]">por mês</span>
        </p>
        <p className="mt-2 text-[16px] text-[#444746]">{d.note}</p>
        <ul className="mb-10 mt-8 space-y-3 text-[16px]">
          {[...COMMON, ...d.lines].map((l) => (
            <li key={l} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-[#0B57D0]" /> {l}</li>
          ))}
        </ul>
        <Link href={`/aluno/assinar?plano=${plan}`} className="mt-auto inline-flex h-14 items-center justify-center rounded-full bg-[#1F1F1F] text-[16px] font-medium text-white transition-colors hover:bg-[#444746]">
          Assinar {plan}
        </Link>
      </div>
    </div>
  );
}
