"use client";

import Link from "next/link";
import { useSubscriber } from "@/components/premium/SubscriberProvider";
import PlanPicker from "@/components/premium/PlanPicker";
import { plusFont } from "@/components/premium/plusFont";

/** Assinatura no fim da matéria, depois dos comentários. Quem já assina não vê. */
export default function SubscribeCTA() {
  const { loading, isSubscriber } = useSubscriber();
  if (loading || isSubscriber) return null;

  return (
    <section aria-labelledby="assine" className={`${plusFont.className} mt-14 px-1 pb-4 text-center text-[#1f1f1f]`}>
      <h2 id="assine" className="plus-gradiente mx-auto w-fit pb-1 text-[34px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[40px]">MonatizaPlus</h2>
      <p className="mx-auto mb-6 mt-2 max-w-[40ch] text-[15px] leading-relaxed text-balance text-[#444746]">Portal completo sem anúncios, revistas, newsletter e notícias no WhatsApp.</p>
      <PlanPicker />
      <p className="mt-5 flex justify-center gap-6 text-[13px] text-[#444746]">
        <Link href="/assinantes" className="py-1 hover:text-[#1f1f1f] hover:underline">Saiba mais</Link>
        <Link href="/painel/login" className="py-1 hover:text-[#1f1f1f] hover:underline">Já sou assinante</Link>
      </p>
    </section>
  );
}
