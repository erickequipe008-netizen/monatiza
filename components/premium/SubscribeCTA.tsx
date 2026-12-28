"use client";

import Link from "next/link";
import { useSubscriber } from "@/components/premium/SubscriberProvider";

const PLANS = [
  { name: "Anual", price: "R$ 199", per: "/ano", note: "Equivale a R$ 16,58 por mês", href: "/assinar?plano=anual", cta: "Assinar anual", main: true },
  { name: "Mensal", price: "R$ 19,90", per: "/mês", note: "7 dias grátis. Cancele quando quiser", href: "/assinar?plano=mensal", cta: "Começar 7 dias grátis", main: false },
];

/** Assinatura no fim da matéria, depois dos comentários. Quem já assina não vê. */
export default function SubscribeCTA() {
  const { loading, isSubscriber } = useSubscriber();
  if (loading || isSubscriber) return null;

  return (
    <section aria-labelledby="assine" className="mt-10 rounded-md border border-zinc-200 p-5 font-sans sm:p-7">
      <h2 id="assine" className="text-[20px] font-bold tracking-tight text-zinc-950">MonatizaPlus</h2>
      <p className="mt-1 text-[15px] leading-relaxed text-zinc-600">Matérias exclusivas, revistas digitais e leitura sem anúncios.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {PLANS.map((p) => (
          <div key={p.name} className="flex flex-col rounded-md border border-zinc-200 p-5">
            <p className="text-[14px] font-medium text-zinc-600">{p.name}</p>
            <p className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-zinc-950">
              {p.price}<span className="text-[14px] font-normal tracking-normal text-zinc-600">{p.per}</span>
            </p>
            <p className="mb-5 mt-1 text-[13px] text-zinc-600">{p.note}</p>
            <Link
              href={p.href}
              className={`mt-auto flex h-11 items-center justify-center rounded-md text-[14px] font-semibold transition ${p.main ? "bg-[#1b1b1b] text-white hover:bg-black" : "border border-zinc-300 text-zinc-900 hover:border-zinc-900"}`}
            >
              {p.cta}
            </Link>
          </div>
        ))}
      </div>
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-zinc-600">
        <Link href="/painel/login" className="underline underline-offset-4 hover:text-zinc-950">Já sou assinante</Link>
        <Link href="/termos" className="underline underline-offset-4 hover:text-zinc-950">Regulamento</Link>
      </p>
    </section>
  );
}
