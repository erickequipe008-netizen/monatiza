"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import AuthShell, { AuthError, AuthField, authBtn } from "@/components/premium/AuthShell";

// Recuperação de senha: envia o link para criar uma nova.
export default function RecuperarPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/painel/redefinir`,
    });
    setBusy(false);
    if (err) return setError("Não foi possível enviar o e-mail. Confira o endereço e tente de novo.");
    setSent(true);
  }

  const back = <Link href="/painel/login" className="mt-6 block text-center text-[14px] font-semibold text-zinc-400 hover:text-zinc-200">Voltar para entrar</Link>;

  if (sent)
    return (
      <AuthShell title="Confira seu e-mail">
        <p className="-mt-3 text-[15px] leading-relaxed text-zinc-300">Enviamos para <b className="text-zinc-100">{email}</b> o link para criar uma nova senha.</p>
        {back}
      </AuthShell>
    );

  return (
    <AuthShell title="Recuperar senha">
      <form onSubmit={submit} className="space-y-5">
        <AuthField label="E-mail da conta" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} hint="Você recebe um link para criar uma nova senha." />
        <AuthError>{error}</AuthError>
        <button type="submit" disabled={busy} className={authBtn}>{busy ? "Enviando" : "Enviar link"}</button>
      </form>
      {back}
    </AuthShell>
  );
}
