import Link from "next/link";
import { BookDrawing } from "@/components/escola/Drawings";
import { brl, SCHOOL_PLANS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;

/** Os dois planos, lado a lado. O anual é o destaque. */
export default function Plans() {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-5">
      <Plan
        name="Anual"
        price={anual.perMonth}
        lines={[`${brl(anual.charge)} em um pagamento`, "12 meses de acesso", "Cartão de crédito ou Pix", `${brl(mensal.charge * 12 - anual.charge)} a menos que o mensal em um ano`]}
        href="/aluno/assinar?plano=anual"
        cta="Assinar anual"
        strong
      />
      <Plan
        name="Mensal"
        price={mensal.perMonth}
        lines={["Cobrança todo mês", "Cartão de crédito", "Cancele quando quiser, no seu painel"]}
        href="/aluno/assinar?plano=mensal"
        cta="Assinar mensal"
      />
    </div>
  );
}

function Plan({ name, price, lines, href, cta, strong }: { name: string; price: number; lines: string[]; href: string; cta: string; strong?: boolean }) {
  return (
    <div className={`relative flex flex-col overflow-hidden rounded-[28px] p-7 md:p-11 ${strong ? "bg-black text-white" : "bg-[#F4F4F6]"}`}>
      {strong && <BookDrawing light className="absolute right-6 top-5 w-[92px] md:right-10 md:top-8 md:w-[132px]" />}
      <h3 className="text-[20px] font-semibold">{name}</h3>
      <p className="mt-10 flex flex-wrap items-baseline gap-x-2.5 md:mt-16">
        <span className="esc-display text-[60px] md:text-[84px]">{brl(price)}</span>
        <span className="text-[17px]">por mês</span>
      </p>
      <ul className="mb-9 mt-4 space-y-1.5 text-[16px] leading-snug">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <Link
        href={href}
        className={`mt-auto inline-flex h-14 items-center justify-center rounded-xl px-7 text-[16px] font-semibold transition-colors ${
          strong ? "bg-white text-black hover:bg-[#E4E4E9]" : "bg-black text-white hover:bg-[#2B2B30]"
        }`}
      >
        {cta}
      </Link>
    </div>
  );
}
