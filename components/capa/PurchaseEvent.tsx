"use client";

import { useEffect } from "react";
import { track } from "@/components/capa/pixel";

/** Compra confirmada: conta uma vez por pedido, mesmo se a página for recarregada. */
export default function PurchaseEvent({ id, value }: { id: string; value: number }) {
  useEffect(() => {
    const key = `capa-compra-${id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      /* sem armazenamento: o eventID evita a contagem dupla na Meta */
    }
    track("Purchase", { value, currency: "BRL" }, id);
  }, [id, value]);
  return null;
}
