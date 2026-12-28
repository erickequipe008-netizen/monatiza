"use client";

import { useState } from "react";
import Link from "next/link";
import { useSubscriber } from "@/components/premium/SubscriberProvider";
import { plusFont } from "@/components/premium/plusFont";
import { PLUS, type PlusPlan } from "@/lib/plus";

const OPTIONS: { key: PlusPlan; name: string; cta: string }[] = [
  { key: "anual", name: "Anual", cta: "Assinar anual" },
  { key: "mensal", name: "Mensal", cta: "Começar 7 dias grátis" },
];

/** Assinatura no fim da matéria, depois dos comentários. Quem já assina não vê. */
export default function SubscribeCTA() {
  const { loading, isSubscriber } = useSubscriber();
  const [plan, setPlan] = useState<PlusPlan>("anual");
  if (loading || isSubscriber) return null;

  return (
    <section aria-labelledby="assine" className={`${plusFont.className} mt-14 px-1 pb-4 text-center text-[#1f1f1f]`}>
      <h2 id="assine" className="plus-gradiente mx-auto w-fit pb-1 text-[40px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[52px]">MonatizaPlus</h2>
      <p className="mx-auto mt-2 max-w-[34ch] text-[16px] leading-relaxed text-balance text-[#444746]">Matérias exclusivas, revistas digitais e leitura sem anúncios.</p>

      <div role="radiogroup" aria-label="Plano" className="mx-auto mt-7 grid max-w-[400px] grid-cols-2 rounded-[20px] bg-[#f0f4f9] p-1.5">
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
        {OPTIONS.find((o) => o.key === plan)!.cta}
      </Link>
      <p className="mt-3 text-[13px] text-[#444746]">Cancele quando quiser</p>

      <p className="mt-5 flex justify-center gap-6 text-[13px] text-[#444746]">
        <Link href="/painel/login" className="py-1 hover:text-[#1f1f1f] hover:underline">Já sou assinante</Link>
        <Link href="/termos" className="py-1 hover:text-[#1f1f1f] hover:underline">Regulamento</Link>
      </p>
    </section>
  );
}
