import Link from "next/link";
import { brl, SCHOOL_PLANS } from "@/lib/school";

const { mensal, anual } = SCHOOL_PLANS;

/** Os dois planos, lado a lado. O anual é o destaque. */
export default function Plans() {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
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
    <div className={`flex flex-col rounded-lg p-7 md:p-10 ${strong ? "bg-[#FFD84A] text-[#14211D]" : "bg-[#EDF2F0] text-[#14211D]"}`}>
      <h3 className="text-[20px] font-semibold">{name}</h3>
      <p className="mt-5 flex items-baseline gap-2">
        <span className="text-[44px] font-bold leading-none tracking-[-0.035em] md:text-[60px]">{brl(price)}</span>
        <span className="text-[16px]">por mês</span>
      </p>
      <ul className="mb-9 mt-6 space-y-1.5 text-[16px] leading-snug">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <Link
        href={href}
        className="mt-auto inline-flex h-[52px] items-center justify-center rounded-md bg-[#143D33] px-7 text-[16px] font-semibold text-white transition-colors hover:bg-[#0E2C25]"
      >
        {cta}
      </Link>
    </div>
  );
}
