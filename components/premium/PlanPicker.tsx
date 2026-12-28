"use client";

import { useState } from "react";
import Link from "next/link";
import { PLUS, type PlusPlan } from "@/lib/plus";

const OPTIONS: { key: PlusPlan; name: string }[] = [
  { key: "anual", name: "Anual" },
  { key: "mensal", name: "Mensal" },
];

/** Escolha do plano do MonatizaPlus: na página de assinatura e no fim das matérias. */
export default function PlanPicker() {
  const [plan, setPlan] = useState<PlusPlan>("anual");
  return (
    <div className="text-center">
      <div role="radiogroup" aria-label="Plano" className="mx-auto grid max-w-[400px] grid-cols-2 rounded-[20px] bg-[#f0f4f9] p-1.5">
        {OPTIONS.map((o) => (
          <label key={o.key} className={`cursor-pointer rounded-2xl px-3 py-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0b57d0] ${plan === o.key ? "bg-white" : "text-[#444746] hover:text-[#1f1f1f]"}`}>
            <input type="radio" name="plano-plus" value={o.key} checked={plan === o.key} onChange={() => setPlan(o.key)} className="sr-only" />
            <span className="block text-[13px]">{o.name}</span>
            <span className="mt-0.5 block text-[19px] font-medium tracking-[-0.01em]">
              {PLUS[o.key].price}<span className="text-[13px] font-normal text-[#444746]">{PLUS[o.key].per}</span>
            </span>
          </label>
        ))}
      </div>
      <Link href={`/assinar?plano=${plan}`} className="mt-5 inline-flex h-12 items-center justify-center rounded-full bg-[#1f1f1f] px-8 text-[15px] font-medium text-white transition-colors hover:bg-[#444746]">
        Assinar {plan}
      </Link>
      <p className="mt-3 text-[13px] text-[#444746]">Cancele quando quiser</p>
    </div>
  );
}
