"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { safeNext } from "@/lib/school";
import { supabase } from "@/lib/supabase/client";
import AuthShell, { AuthError, AuthField, AuthOr, authBtn } from "@/components/premium/AuthShell";
import GoogleAuthButton from "@/components/premium/GoogleAuthButton";

const toHandle = (s: string) => s.normalize("NFD").replace(/[^a-zA-Z0-9_]/g, "").toLowerCase().slice(0, 20);

function Cadastro() {
  const next = safeNext(useSearchParams().get("next"), "/app");
  const [name, setName] = useState("");
  const [ownHandle, setOwnHandle] = useState<string | null>(null); // null: sugerido a partir do nome
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const handle = ownHandle ?? toHandle(name);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Digite seu nome.");
    if (handle.length < 3) return setError("O nome de usuário precisa de pelo menos 3 caracteres.");
    if (password.length < 6) return setError("A senha precisa de pelo menos 6 caracteres.");

    setBusy(true);
    try {
      const { data: up, error: upErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { name: name.trim(), handle } },
      });
      if (upErr) {
        setError(/already/i.test(upErr.message) ? "Este e-mail já tem conta. Entre com ele." : "Não foi possível criar a conta. Confira os dados e tente de novo.");
        return;
      }
      if (!up.session) {
        const { error: inErr } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (inErr) {
          setError("Confirme seu e-mail pelo link que enviamos e depois entre.");
          return;
        }
      }
      window.location.href = `/painel/boas-vindas?next=${encodeURIComponent(next)}`;
    } catch {
      setError("Sem conexão. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Criar conta" tab="cadastro" next={next}>
      <GoogleAuthButton next={next} label="Continuar com o Google" />
      <AuthOr />
      <form onSubmit={submit} className="space-y-5">
        <AuthField label="Nome" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <AuthField label="Nome de usuário" prefix="@" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={handle} onChange={(e) => setOwnHandle(toHandle(e.target.value))} />
        <AuthField label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <AuthField label="Senha" type="password" autoComplete="new-password" required hint="Use 6 caracteres ou mais." value={password} onChange={(e) => setPassword(e.target.value)} />
        <AuthError>{error}</AuthError>
        <button type="submit" disabled={busy} className={authBtn}>{busy ? "Criando conta" : "Criar conta"}</button>
      </form>
      <p className="mt-5 text-center text-[13px] leading-relaxed text-zinc-400">
        Ao criar a conta, você aceita os <Link href="/termos" className="underline underline-offset-4 hover:text-zinc-200">Termos</Link> e a{" "}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-zinc-200">Política de Privacidade</Link>.
      </p>
    </AuthShell>
  );
}

export default function CadastroPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0c]" />}>
      <Cadastro />
    </Suspense>
  );
}
