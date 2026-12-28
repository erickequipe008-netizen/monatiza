import Link from "next/link";
import { Check } from "lucide-react";
import { brl, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;
export const TRIAL_HREF = "/aluno/cadastro?next=/aluno/teste";

const CARDS = [
  {
    name: "Teste grátis", price: brl(0).replace(",00", ""), per: `por ${TRIAL_DAYS} dias`, note: "Sem cartão e sem cobrança no fim.",
    lines: ["Um curso à sua escolha", "Todas as aulas desse curso", "Progresso salvo se você assinar depois"],
    href: TRIAL_HREF, cta: "Testar grátis",
  },
  {
    name: "Anual", price: brl(anual.perMonth), per: "por mês", note: `${brl(anual.charge)} em um pagamento, no cartão ou Pix.`, tag: `Economize ${brl(mensal.charge * 12 - anual.charge)}`,
    lines: ["Todos os cursos incluídos no plano", "Cursos novos assim que são publicados", "Materiais para baixar", "12 meses de acesso, sem renovação automática"],
    href: "/aluno/assinar?plano=anual", cta: "Assinar anual",
  },
  {
    name: "Mensal", price: brl(mensal.perMonth), per: "por mês", note: "Cobrado no cartão todo mês.",
    lines: ["Todos os cursos incluídos no plano", "Cursos novos assim que são publicados", "Materiais para baixar", "Cancele quando quiser, no seu painel"],
    href: "/aluno/assinar?plano=mensal", cta: "Assinar mensal",
  },
];

/** Teste, anual e mensal lado a lado. O anual vem em destaque. */
export default function Prices() {
  return (
    <ul className="grid items-center gap-5 md:grid-cols-[1fr_1.12fr_1fr] md:gap-0">
      {CARDS.map((c) => {
        const top = !!c.tag;
        return (
          <li key={c.name} className={`flex flex-col rounded-[28px] p-7 md:p-9 ${top ? "bg-white text-[#1F1F1F] max-md:order-first md:z-10 md:py-12" : "bg-[#1C1D1F] text-white md:min-h-[520px]"} ${c.name === "Mensal" ? "md:rounded-l-none md:pl-10" : top ? "" : "md:rounded-r-none md:pr-10"}`}>
            <div className="flex min-h-8 items-center justify-between gap-3">
              <h3 className="text-[20px] font-medium">{c.name}</h3>
              {top && <span className="rounded-full bg-[#D3E3FD] px-3.5 py-1.5 text-[13.5px] font-medium text-[#0B57D0]">{c.tag}</span>}
            </div>
            <p className="mt-6 flex flex-wrap items-baseline gap-x-2">
              <span className={`esc-display ${top ? "text-[56px] md:text-[64px]" : "text-[44px]"}`}>{c.price}</span>
              <span className="text-[16px]">{c.per}</span>
            </p>
            <p className={`mt-2 text-[15px] ${top ? "text-[#444746]" : "text-white/70"}`}>{c.note}</p>
            <ul className="mb-9 mt-7 space-y-3 text-[16px] leading-snug">
              {c.lines.map((l) => <li key={l} className="flex gap-3"><Check size={19} className={`mt-0.5 shrink-0 ${top ? "text-[#0B57D0]" : "text-[#A8C7FA]"}`} /> {l}</li>)}
            </ul>
            <Link href={c.href} className={`mt-auto inline-flex h-14 items-center justify-center rounded-full text-[17px] font-medium transition-colors ${top ? "bg-[#0B57D0] text-white hover:bg-[#0842A0]" : "bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]"}`}>{c.cta}</Link>
          </li>
        );
      })}
    </ul>
  );
}
