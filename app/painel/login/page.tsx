"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { safeNext } from "@/lib/school";
import { supabase } from "@/lib/supabase/client";
import AuthShell, { AuthError, AuthField, AuthOr, authBtn } from "@/components/premium/AuthShell";
import GoogleAuthButton from "@/components/premium/GoogleAuthButton";

function Login() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), "/app");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(/not confirmed/i.test(err.message) ? "Confirme seu e-mail pelo link que enviamos e tente de novo." : "E-mail ou senha incorretos.");
      setBusy(false);
      return;
    }
    router.push(next);
  }

  return (
    <AuthShell title="Entrar" tab="login" next={next}>
      <GoogleAuthButton next={next} label="Continuar com o Google" />
      <AuthOr />
      <form onSubmit={submit} className="space-y-5">
        <AuthField label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <AuthField
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          side={<Link href="/painel/recuperar" className="text-zinc-400 hover:text-zinc-200">Esqueci minha senha</Link>}
        />
        <AuthError>{error}</AuthError>
        <button type="submit" disabled={busy} className={authBtn}>{busy ? "Entrando" : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}

export default function PainelLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0c]" />}>
      <Login />
    </Suspense>
  );
}
