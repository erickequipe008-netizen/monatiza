"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, Loader2, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { supportWhatsAppUrl } from "@/lib/support";

/**
 * Painel travado: assinatura com pagamento em atraso ou cancelada.
 * Nada de publicar, cursos ou créditos até regularizar ou assinar de novo.
 */
export default function PlanLockScreen({ status, credits }: { status: "past_due" | "canceled"; credits: number }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function payNow() {
    setErr("");
    setBusy(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch("/api/colunista/portal", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token ?? ""}` },
      });
      const j = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !j.url) return setErr(j.error || "Não foi possível abrir o pagamento.");
      window.location.assign(j.url);
    } finally {
      setBusy(false);
    }
  }

  const pastDue = status === "past_due";

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fdecee] text-[#E0263B]">
        <Lock size={24} />
      </span>
      <h1 className="mt-5 text-[24px] font-semibold tracking-tight">
        {pastDue ? "Pagamento pendente" : "Assinatura cancelada"}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#55565c]">
        {pastDue
          ? "Não conseguimos confirmar o pagamento da sua assinatura. Até regularizar, publicações, créditos e cursos ficam bloqueados."
          : "Sua assinatura de colunista foi encerrada. Para voltar a publicar e acessar os cursos, assine um dos planos atuais."}
      </p>
      {credits > 0 && (
        <p className="mt-3 text-[15px] font-medium text-[#1b1b1d]">
          {credits === 1 ? "Você tem 1 crédito guardado. Ele volta" : `Você tem ${credits} créditos guardados. Eles voltam`} {pastDue ? "quando o pagamento for confirmado." : "com a nova assinatura."}
        </p>
      )}

      <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        {pastDue ? (
          <button
            onClick={payNow}
            disabled={busy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#1b1b1d] px-6 text-[15px] font-medium text-white hover:bg-black disabled:opacity-60"
          >
            {busy && <Loader2 size={16} className="animate-spin" />} Regularizar pagamento
          </button>
        ) : (
          <Link
            href="/colunistas#planos"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#1b1b1d] px-6 text-[15px] font-medium text-white hover:bg-black"
          >
            Ver planos atuais
          </Link>
        )}
        <a
          href={supportWhatsAppUrl("Olá! Preciso de ajuda com a minha assinatura de colunista.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-medium text-[#1b1b1d] hover:bg-[#ecebe8]"
        >
          <MessageCircle size={16} /> Falar com o suporte
        </a>
      </div>
      {err && <p className="mt-4 text-[13px] text-red-600">{err}</p>}
      {pastDue && (
        <p className="mt-6 text-[13px] text-[#8a8b91]">
          O acesso volta sozinho depois do pagamento. Se a assinatura for cancelada, seu plano e preço atuais não voltam.
        </p>
      )}
    </main>
  );
}
