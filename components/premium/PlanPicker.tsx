"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { PLUS, type PlusPlan } from "@/lib/plus";

const OPTIONS: { key: PlusPlan; name: string }[] = [
  { key: "anual", name: "Anual" },
  { key: "mensal", name: "Mensal" },
];

/** Escolha do plano do MonatizaPlus: na página de assinatura e no fim das matérias. */
export default function PlanPicker({ left = false }: { left?: boolean }) {
  const group = useId();
  const [plan, setPlan] = useState<PlusPlan>("anual");
  return (
    <div className={`mx-auto max-w-[380px] text-center ${left ? "lg:mx-0" : ""}`}>
      <div role="radiogroup" aria-label="Plano" className="grid grid-cols-2 gap-2">
        {OPTIONS.map((o) => (
          <label key={o.key} className={`cursor-pointer rounded-2xl border px-3 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0b57d0] ${plan === o.key ? "border-[#0b57d0] bg-[#e8f0fe] text-[#0842a0]" : "border-[#dadce0] bg-white text-[#1f1f1f] hover:border-[#0b57d0]"}`}>
            <input type="radio" name={group} value={o.key} checked={plan === o.key} onChange={() => setPlan(o.key)} className="sr-only" />
            <span className="block text-[13px]">{o.name}</span>
            <span className="mt-0.5 block text-[18px] font-medium tracking-[-0.01em]">
              {PLUS[o.key].price}<span className="text-[13px] font-normal">{PLUS[o.key].per}</span>
            </span>
          </label>
        ))}
      </div>
      <Link href={`/assinar?plano=${plan}`} className="mt-3 flex h-11 items-center justify-center rounded-full bg-[#0b57d0] px-8 text-[14px] font-medium text-white transition-colors hover:bg-[#0842a0]">
        Assinar {plan}
      </Link>
      <p className="mt-2.5 text-[13px] text-[#444746]">Cartão ou Pix. Cancele quando quiser.</p>
    </div>
  );
}
