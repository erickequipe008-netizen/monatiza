"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import AuthCard, { Field, primaryBtn } from "@/components/escola/AuthCard";

export default function RecuperarPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"" | "busy" | "sent" | "err">("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    localStorage.setItem("mz_redefinir_volta", "/aluno");
    // mesma página de nova senha do site (endereço já liberado no Supabase)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/painel/redefinir` });
    setState(error ? "err" : "sent");
  }

  return (
    <AuthCard title="Recuperar senha">
      {state === "sent" ? (
        <p className="text-[16px] leading-relaxed text-[#444746]">Se {email} tiver uma conta, o link para criar uma nova senha chega em alguns minutos.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="E-mail da conta" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {state === "err" && <p role="alert" className="text-[15px] text-[#B3261E]">Não foi possível enviar o link. Aguarde um minuto e tente de novo.</p>}
          <button disabled={state === "busy"} className={`${primaryBtn} w-full`}>{state === "busy" ? "Enviando" : "Enviar link"}</button>
        </form>
      )}
      <Link href="/aluno/entrar" className="mt-6 block text-center text-[15px] underline underline-offset-2">Voltar para entrar</Link>
    </AuthCard>
  );
}
