import Link from "next/link";
import { Check } from "lucide-react";
import { brl, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;
/** Escolheu o plano: cria a conta (ou só entra, se já tiver) e segue dali. */
const signup = (next: string) => `/aluno/cadastro?next=${encodeURIComponent(next)}`;
const LINES = ["Todos os cursos incluídos no plano", "Cursos novos assim que são publicados", "Materiais para baixar"];

const CARDS = [
  {
    name: "Mensal", tag: `${TRIAL_DAYS} dias grátis`, price: brl(mensal.perMonth), main: true,
    note: `Comece grátis, sem cartão. Assine depois por ${brl(mensal.charge)} ao mês.`,
    lines: [...LINES, "Cancele quando quiser, no seu painel"],
    href: signup("/aluno/teste"), cta: `Começar ${TRIAL_DAYS} dias grátis`,
  },
  {
    name: "Anual", tag: `Economize ${brl(mensal.charge * 12 - anual.charge)}`, price: brl(anual.perMonth), main: false,
    note: `${brl(anual.charge)} em um pagamento, no cartão ou Pix.`,
    lines: [...LINES, "12 meses de acesso, sem renovação automática"],
    href: signup("/aluno/assinar?plano=anual"), cta: "Assinar anual",
  },
];

/** Os dois planos da Escola, na página inicial. */
export default function Prices() {
  return (
    <ul className="mx-auto grid max-w-[1000px] gap-5 md:grid-cols-2">
      {CARDS.map((c) => (
        <li key={c.name} className={`flex flex-col rounded-[32px] p-6 md:p-10 ${c.main ? "bg-white text-[#1F1F1F]" : "bg-[#1C1D1F] text-white"}`}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[22px] font-medium">{c.name}</h3>
            <span className={`rounded-full px-4 py-2 text-[14.5px] font-medium ${c.main ? "bg-[#D3E3FD] text-[#0B57D0]" : "bg-white/12"}`}>{c.tag}</span>
          </div>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-2.5">
            <span className="esc-display text-[52px] md:text-[68px]">{c.price}</span>
            <span className="text-[17px]">por mês</span>
          </p>
          <p className={`mt-3 text-[16px] leading-relaxed md:min-h-[52px] ${c.main ? "text-[#444746]" : "text-white/75"}`}>{c.note}</p>
          <ul className="mb-7 mt-6 space-y-3 md:mb-9 text-[17px] leading-snug">
            {c.lines.map((l) => <li key={l} className="flex gap-3"><Check size={20} className={`mt-0.5 shrink-0 ${c.main ? "text-[#0B57D0]" : "text-[#A8C7FA]"}`} /> {l}</li>)}
          </ul>
          <Link href={c.href} className={`mt-auto inline-flex h-[60px] items-center justify-center rounded-full text-[18px] font-medium transition-colors ${c.main ? "bg-[#0B57D0] text-white hover:bg-[#0842A0]" : "bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]"}`}>{c.cta}</Link>
        </li>
      ))}
    </ul>
  );
}
