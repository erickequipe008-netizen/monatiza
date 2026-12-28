import Link from "next/link";
import { Check } from "lucide-react";
import { brl, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;
/** Escolheu o plano: cria a conta (ou só entra, se já tiver) e segue dali. */
const signup = (next: string) => `/aluno/cadastro?next=${encodeURIComponent(next)}`;
const LINES = ["Todos os cursos do plano", "Cursos novos assim que são publicados", "Materiais de apoio e avaliações"];

const CARDS = [
  {
    name: "Mensal", tag: `${TRIAL_DAYS} dias grátis`, price: brl(mensal.charge), main: true,
    note: `Cartão obrigatório. A cobrança começa depois dos ${TRIAL_DAYS} dias; cancele antes e não pague nada.`,
    lines: [...LINES, "Cancele quando quiser, pelo painel"],
    href: signup("/aluno/assinar?plano=mensal"), cta: "Começar gratuitamente",
  },
  {
    // o total é cobrado de uma vez: a nota pequena precisa continuar dizendo isso
    name: "Anual", tag: `Economize ${Math.round((1 - anual.perMonth / mensal.perMonth) * 100)}%`, price: brl(anual.perMonth), main: false,
    note: `Pagamento único de ${brl(anual.charge)}, no cartão ou Pix.`,
    lines: [...LINES, "12 meses de acesso, sem renovação automática"],
    href: signup("/aluno/assinar?plano=anual"), cta: "Assinar plano anual",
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
