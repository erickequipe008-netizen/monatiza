"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Cover from "@/components/escola/Cover";
import { primaryBtn } from "@/components/escola/AuthCard";
import { schoolApi, useStudent } from "@/components/escola/StudentShell";
import { brl, dateBR, SCHOOL_PLANS, TRIAL_DAYS, type PlanKey } from "@/lib/school";

function Assinar() {
  const sp = useSearchParams();
  const { plan, courses } = useStudent();
  const course = courses.find((c) => c.id === Number(sp.get("curso")));
  const [choice, setChoice] = useState<PlanKey>(sp.get("plano") === "mensal" && !plan.active ? "mensal" : "anual");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pay(body: object) {
    setBusy(true);
    setErr("");
    const { ok, json } = await schoolApi<{ url?: string }>("/api/escola/checkout", body);
    if (ok && json.url) return window.location.assign(json.url);
    setBusy(false);
    setErr(json.error || "Não foi possível abrir o pagamento. Tente de novo.");
  }

  const error = err && <p role="alert" className="mt-4 text-[15px] text-[#B3261E]">{err}</p>;
  const h1 = "text-[26px]";

  if (sp.get("curso")) {
    if (!course || (!course.price_cents && !course.open))
      return (
        <>
          <h1 className={h1}>Este curso não está à venda</h1>
          <Link href="/aluno/explorar" className="mt-4 inline-block text-[16px] underline underline-offset-4">Ver outros cursos</Link>
        </>
      );
    if (course.open)
      return (
        <>
          <h1 className={h1}>Você já tem este curso</h1>
          <Link href={`/aluno/curso/${course.id}`} className={`${primaryBtn} mt-6`}>Abrir curso</Link>
        </>
      );
    return (
      <div className="mx-auto max-w-[460px]">
        <div className="grid grid-cols-[120px_1fr] items-center gap-6">
          <Cover c={course} />
          <div>
            <h1 className="text-[34px]">{course.title}</h1>
            <p className="mt-2 text-[16px] text-[#444746]">Pagamento único, no cartão ou Pix</p>
          </div>
        </div>
        <button disabled={busy} onClick={() => pay({ course_id: course.id })} className={`${primaryBtn} mt-8 w-full`}>
          {busy ? "Abrindo pagamento" : `Pagar ${brl(course.price_cents!)}`}
        </button>
        {error}
      </div>
    );
  }

  // mensal ativo pode passar para o anual; anual ativo só espera vencer
  if (plan.active && plan.plan === "anual" && plan.until)
    return (
      <>
        <h1 className={h1}>Seu plano anual vale até {dateBR(plan.until)}</h1>
        <Link href="/aluno" className={`${primaryBtn} mt-6`}>Ir para meus cursos</Link>
      </>
    );

  const options: { key: PlanKey; price: string; note: string; total?: string }[] = [
    { key: "anual", price: `${brl(SCHOOL_PLANS.anual.perMonth)} por mês`, note: "12 meses de acesso, no cartão ou Pix.", total: `Pagamento único de ${brl(SCHOOL_PLANS.anual.charge)}` },
    { key: "mensal", price: `${brl(SCHOOL_PLANS.mensal.perMonth)} por mês`, note: plan.canTrial ? `${TRIAL_DAYS} dias grátis. Depois, a mensalidade é cobrada no cartão ou por Pix Automático. Cancele quando quiser.` : "Cobrado todo mês, no cartão ou por Pix Automático. Cancele quando quiser." },
  ];

  return (
    <div className="mx-auto max-w-[460px]">
      <h1 className={h1}>{plan.active ? "Mudar para o anual" : "Escolha seu plano"}</h1>
      <div className="mt-7 space-y-3" role="radiogroup" aria-label="Plano">
        {options
          .filter((o) => !(plan.active && o.key === "mensal"))
          .map((o) => (
            <label
              key={o.key}
              className={`flex cursor-pointer gap-4 rounded-xl border-2 p-5 ${choice === o.key ? "border-[#1F1F1F] bg-[#F5F5F4]" : "border-[#E1E3E1]"}`}
            >
              <input type="radio" name="plano" checked={choice === o.key} onChange={() => setChoice(o.key)} className="mt-1.5 h-4 w-4 accent-[#0F0F0F]" />
              <span>
                <span className="block text-[17px] font-semibold">{SCHOOL_PLANS[o.key].name}</span>
                <span className="mt-1 block esc-display text-[21px]">{o.price}</span>
                <span className="mt-1 block text-[15px] leading-snug text-[#444746]">{o.note}</span>
                {o.total && <span className="mt-1 block text-[13px] text-[#5B6065]">{o.total}</span>}
              </span>
            </label>
          ))}
      </div>
      {plan.active && <p className="mt-4 text-[15px] text-[#444746]">A cobrança mensal é encerrada assim que o anual for pago.</p>}
      <button disabled={busy} onClick={() => pay({ plan: choice })} className={`${primaryBtn} mt-6 w-full`}>
        {busy ? "Abrindo pagamento" : choice === "mensal" && plan.canTrial ? `Começar ${TRIAL_DAYS} dias grátis` : "Ir para o pagamento"}
      </button>
      {error}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Assinar />
    </Suspense>
  );
}
