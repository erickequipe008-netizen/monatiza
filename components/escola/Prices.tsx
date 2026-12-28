import Link from "next/link";
import { Check } from "lucide-react";
import { brl, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;
/** Escolheu o plano: cria a conta (ou só entra, se já tiver) e segue dali. */
const signup = (next: string) => `/aluno/cadastro?next=${encodeURIComponent(next)}`;
const LINES = ["Acesso a todos os cursos incluídos", "Novos conteúdos publicados", "Materiais e avaliações disponíveis"];

const CARDS = [
  {
    name: "Mensal", tag: `${TRIAL_DAYS} dias para experimentar`, price: brl(mensal.charge), main: true,
    about: "Para quem prefere flexibilidade e liberdade de escolha.",
    note: "Cartão obrigatório. A primeira cobrança ocorre após os sete dias, salvo cancelamento anterior.",
    lines: [...LINES, "Cancelamento pelo painel"],
    href: signup("/aluno/assinar?plano=mensal"), cta: "Começar gratuitamente",
  },
  {
    // o total é cobrado de uma vez: a nota pequena precisa continuar dizendo isso
    name: "Anual", tag: "Melhor custo-benefício", price: brl(anual.perMonth), main: false,
    about: "Aprenda durante o ano inteiro pagando menos.",
    note: `Pagamento único de ${brl(anual.charge)}. Sem renovação automática.`,
    lines: [...LINES, "12 meses de acesso"],
    href: signup("/aluno/assinar?plano=anual"), cta: "Escolher plano anual",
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
            <span className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[14px] font-medium ${c.main ? "bg-[#D3E3FD] text-[#0B57D0]" : "bg-white/12"}`}>{c.tag}</span>
          </div>
          <p className="mt-7 flex items-baseline gap-x-1.5">
            <span className="esc-display text-[48px] md:text-[64px]">{c.price}</span>
            <span className="text-[18px]">/mês</span>
          </p>
          <p className="mt-4 text-[17px] leading-snug text-balance md:min-h-[47px]">{c.about}</p>
          <ul className="mb-8 mt-7 space-y-3 text-[16.5px] leading-snug">
            {c.lines.map((l) => <li key={l} className="flex gap-3"><Check size={20} className={`mt-px shrink-0 ${c.main ? "text-[#0B57D0]" : "text-[#A8C7FA]"}`} /> {l}</li>)}
          </ul>
          <Link href={c.href} className={`mt-auto inline-flex h-[56px] items-center justify-center rounded-full text-[18px] font-medium transition-colors ${c.main ? "bg-[#0B57D0] text-white hover:bg-[#0842A0]" : "bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]"}`}>{c.cta}</Link>
          <p className={`mt-4 text-[13px] leading-relaxed md:min-h-[42px] ${c.main ? "text-[#5F6368]" : "text-white/70"}`}>{c.note}</p>
        </li>
      ))}
    </ul>
  );
}
