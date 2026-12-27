"use client";

import { useEffect, useRef, useState } from "react";
import { schoolApi, useStudent } from "@/components/escola/StudentShell";

/** Volta do pagamento: confirma, libera e avisa. O Pix pode levar alguns instantes. */
export default function PaymentReturn() {
  const { reload } = useStudent();
  const [state, setState] = useState<"" | "wait" | "ok" | "card" | "slow">("");
  const ran = useRef(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("pagamento");
    if (!id || ran.current) return;
    ran.current = true;
    (async () => {
      setState("wait");
      for (let i = 0; i < 10; i++) {
        const { ok, json } = await schoolApi<{ paid?: boolean; type?: string }>("/api/escola/confirmar", { session_id: id });
        if (ok && json.paid) {
          await reload();
          setState(json.type === "escola_cartao" ? "card" : "ok");
          url.searchParams.delete("pagamento");
          window.history.replaceState(null, "", url.pathname + url.search);
          return;
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
      setState("slow");
    })();
  }, [reload]);

  if (!state) return null;
  return (
    <p role="status" className={`mb-5 rounded-2xl px-4 py-3 text-[14px] font-medium ${state === "ok" || state === "card" ? "bg-[#1F1F1F] text-white" : "bg-[#F0F4F9]"}`}>
      {state === "wait" && "Confirmando seu pagamento"}
      {state === "ok" && "Pagamento confirmado. Suas aulas estão liberadas."}
      {state === "card" && "Cartão atualizado."}
      {state === "slow" && "O pagamento ainda não foi confirmado. O acesso é liberado assim que ele cair."}
    </p>
  );
}
