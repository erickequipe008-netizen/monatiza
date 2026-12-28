import Link from "next/link";
import { Check } from "lucide-react";
import { brl, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;
const saving = brl(mensal.charge * 12 - anual.charge);
/** Escolheu o plano: cria a conta (ou só entra, se já tiver) e segue dali. */
export const signup = (next: string) => `/aluno/cadastro?next=${encodeURIComponent(next)}`;

const CARDS = [
  {
    name: "Mensal", tag: `${TRIAL_DAYS} dias grátis`, price: brl(mensal.charge), per: "por mês, após o período gratuito",
    note: "Para começar sem compromisso e pagar mês a mês, no cartão.",
    lines: ["Acesso aos cursos incluídos na assinatura", "Novos cursos publicados durante a vigência", "Materiais complementares disponíveis", "Área do aluno com progresso salvo", "Cancelamento pelo painel, com acesso até o fim do período pago"],
    href: signup("/aluno/teste"), cta: `Começar ${TRIAL_DAYS} dias grátis`, main: true,
  },
  {
    name: "Anual", tag: `Economia de ${saving}`, price: brl(anual.charge), per: "por ano, em uma única compra",
    note: `Equivale a ${brl(anual.perMonth)} por mês. Não é uma cobrança mensal: você paga uma vez, no cartão ou Pix.`,
    lines: ["Acesso por 12 meses", "Todos os cursos incluídos no plano", "Novos cursos publicados durante a vigência", "Materiais complementares disponíveis", "Sem renovação automática"],
    href: signup("/aluno/assinar?plano=anual"), cta: "Assinar plano anual", main: false,
  },
];

const TRIAL = [
  ["Hoje", "Você cria a conta sem informar cartão."],
  [`Durante ${TRIAL_DAYS} dias`, "Escolhe um curso para começar e assiste às aulas pelo painel."],
  ["Depois", "Nada é cobrado sozinho. A cobrança mensal só começa se você decidir assinar."],
];

const TABLE = [
  ["Acesso aos cursos do plano", "Sim", "Sim"],
  ["Novos cursos", "Sim", "Sim"],
  ["Materiais", "Sim", "Sim"],
  ["Período de acesso", "Mensal", "12 meses"],
  ["Pagamento", "Todo mês, no cartão", "Único, no cartão ou Pix"],
  ["Renovação", "Mensal", "Sem renovação automática"],
  ["Valor", `${brl(mensal.charge)}/mês`, `${brl(anual.charge)}/ano`],
];

/** Planos da Escola na página inicial: cartões, período gratuito e comparação. */
export default function Prices() {
  return (
    <>
      <ul className="grid gap-5 md:grid-cols-2">
        {CARDS.map((c) => (
          <li key={c.name} className={`flex flex-col rounded-[28px] p-6 md:p-10 ${c.main ? "bg-[#1F1F1F] text-white" : "bg-white"}`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="whitespace-nowrap text-[21px] font-medium md:text-[22px]">Plano {c.name.toLowerCase()}</h3>
              <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium md:text-[14px] ${c.main ? "bg-white text-[#1F1F1F]" : "bg-[#D3E3FD] text-[#0842A0]"}`}>{c.tag}</span>
            </div>
            <p className="mt-7"><span className="esc-display block text-[48px] md:text-[60px]">{c.price}</span><span className="mt-2 block text-[17px]">{c.per}</span></p>
            <p className={`mt-4 text-[16px] leading-relaxed md:min-h-[78px] ${c.main ? "text-white/75" : "text-[#444746]"}`}>{c.note}</p>
            <Link href={c.href} className={`mt-6 inline-flex h-14 items-center justify-center rounded-full text-[17px] font-medium transition-colors ${c.main ? "bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]" : "bg-[#0B57D0] text-white hover:bg-[#0842A0]"}`}>{c.cta}</Link>
            <ul className="mt-8 space-y-3.5 text-[16px] leading-snug">
              {c.lines.map((l) => <li key={l} className="flex gap-3"><Check size={19} className={`mt-px shrink-0 ${c.main ? "text-[#A8C7FA]" : "text-[#0B57D0]"}`} /> {l}</li>)}
            </ul>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-7 rounded-[28px] bg-white p-6 md:grid-cols-[1fr_2.6fr] md:gap-12 md:p-10">
        <h3 className="text-[24px] font-medium leading-tight">Como funcionam os {TRIAL_DAYS} dias grátis</h3>
        <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
          {TRIAL.map(([t, x]) => <li key={t}><b className="text-[17px] font-medium">{t}</b><p className="mt-1.5 text-[16px] leading-relaxed text-[#444746]">{x}</p></li>)}
        </ol>
      </div>

      <h3 className="mb-5 mt-14 text-[26px] font-medium md:mt-20">Compare os planos</h3>
      <table className="w-full table-fixed border-collapse text-left text-[14.5px] leading-snug md:text-[17px]">
        <thead>
          <tr className="border-b-2 border-[#1F1F1F]"><th scope="col" className="w-[36%] py-3.5 pr-2 font-medium md:w-[44%]">Característica</th><th scope="col" className="px-2 py-3.5 font-medium">Mensal</th><th scope="col" className="py-3.5 pl-2 font-medium">Anual</th></tr>
        </thead>
        <tbody>
          {TABLE.map(([k, a, b], i) => (
            <tr key={k} className={`border-b border-[#D5DCE5] ${i === TABLE.length - 1 ? "font-medium" : ""}`}><th scope="row" className="py-4 pr-2 font-normal text-[#444746]">{k}</th><td className="px-2 py-4">{a}</td><td className="py-4 pl-2">{b}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
