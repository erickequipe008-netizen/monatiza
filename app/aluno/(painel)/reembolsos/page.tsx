"use client";

import Link from "next/link";
import Rows from "@/components/escola/Rows";
import { useStudent } from "@/components/escola/StudentShell";
import { brl, dateBR } from "@/lib/school";
import { SUPPORT_EMAIL } from "@/lib/support";

export default function ReembolsosPage() {
  const { payments, plan } = useStudent();
  const list = payments.filter((p) => p.refunded_at);
  const ended = plan.plan === "mensal" && (plan.canceling || plan.status === "canceled");
  const link = "font-semibold underline underline-offset-4";
  return (
    <>
      <h1 className="text-[24px]">Cancelamentos e reembolsos</h1>
      {(list.length > 0 || ended) && (
        <Rows
          rows={[
            ...(ended ? [{ key: "plano", title: "Plano mensal cancelado", sub: plan.canceling && plan.until ? `Acesso até ${dateBR(plan.until)}` : "Encerrado", side: null }] : []),
            ...list.map((p) => ({ key: p.id, title: p.description || "Compra", sub: `Devolvido em ${dateBR(p.refunded_at!)}`, side: brl(p.amount_cents || 0) })),
          ]}
        />
      )}
      <div className="mt-6 max-w-[62ch] space-y-3 text-[16px] leading-relaxed text-[#44484C]">
        <p>Para cancelar o plano mensal, vá em <Link href="/aluno/conta" className={link}>Minha conta</Link>.</p>
        <p>Desistiu de uma compra em até 7 dias? Peça a devolução para <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>{SUPPORT_EMAIL}</a> com o e-mail da sua conta.</p>
      </div>
    </>
  );
}
