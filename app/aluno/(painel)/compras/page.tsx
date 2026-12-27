"use client";

import Rows from "@/components/escola/Rows";
import { useStudent } from "@/components/escola/StudentShell";
import { brl, dateBR } from "@/lib/school";

export default function ComprasPage() {
  const list = useStudent().payments.filter((p) => !p.refunded_at);
  return (
    <>
      <h1 className="text-[24px]">Minhas compras</h1>
      {list.length ? <Rows rows={list.map((p) => ({ key: p.id, title: p.description || "Compra", sub: dateBR(p.created_at), side: brl(p.amount_cents || 0) }))} /> : <p className="mt-3 text-[16px] text-[#5B6065]">Você ainda não tem compras.</p>}
    </>
  );
}
