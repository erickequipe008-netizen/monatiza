"use client";

import { useEffect, useState } from "react";
import { track } from "@/components/capa/pixel";
import { CAPA_PRICE, CAPA_PRICE_LABEL } from "@/lib/capa";
import s from "@/app/capa/capa.module.css";

/** Abre o pagamento na Stripe. Leva junto a origem do anúncio (utm_*). */
export default function PayButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Voltar do pagamento pelo botão do navegador restaura a página com o botão travado.
  useEffect(() => {
    const unlock = (e: PageTransitionEvent) => e.persisted && setLoading(false);
    window.addEventListener("pageshow", unlock);
    return () => window.removeEventListener("pageshow", unlock);
  }, []);

  async function pay() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/checkout/revista", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new URLSearchParams(window.location.search))),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!json.url) throw new Error(json.error);
      track("InitiateCheckout", { value: CAPA_PRICE, currency: "BRL" });
      window.location.href = json.url;
    } catch (e) {
      setError(e instanceof Error && e.name === "Error" && e.message ? e.message : "Sem conexão. Confira a internet e tente de novo.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" className={s.buy} onClick={pay} disabled={loading}>
        {loading ? "Abrindo o pagamento…" : `Participar por ${CAPA_PRICE_LABEL}`}
      </button>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
    </div>
  );
}
