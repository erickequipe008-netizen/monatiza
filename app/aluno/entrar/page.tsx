"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import AuthCard, { Field, GoogleLogin, primaryBtn } from "@/components/escola/AuthCard";
import { safeNext } from "@/lib/school";

function Entrar() {
  const next = safeNext(useSearchParams().get("next"));
  const [step, setStep] = useState<"email" | "senha">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const signup = `/aluno/cadastro?next=${encodeURIComponent(next)}`;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && window.location.replace(next));
  }, [next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (step === "email") return setStep("senha");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (!error) return window.location.replace(next);
    setBusy(false);
    setErr(/confirm/i.test(error.message) ? "Confirme seu e-mail pelo link que enviamos e tente de novo." : "E-mail ou senha incorretos.");
  }

  return (
    <AuthCard title="Entrar" subtitle={step === "email" ? "Escolha como deseja entrar na sua conta" : undefined}>
      <form onSubmit={submit} className="space-y-4">
        {step === "email" ? (
          <Field key="email" label="E-mail" type="email" name="email" autoComplete="username" placeholder="Digite seu e-mail" required value={email} onChange={(e) => setEmail(e.target.value)} />
        ) : (
          <>
            <p className="flex items-baseline justify-between gap-4 text-[16px]">
              <span className="min-w-0 truncate">{email}</span>
              <button type="button" onClick={() => { setStep("email"); setErr(""); }} className="shrink-0 text-[14px] underline underline-offset-2">Trocar</button>
            </p>
            {/* ajuda o gerenciador de senhas a saber de quem é a senha */}
            <input type="email" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden className="sr-only" />
            <Field key="senha" label="Senha" type="password" name="password" autoComplete="current-password" placeholder="Digite sua senha" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
          </>
        )}
        {err && <p role="alert" className="text-[15px] text-[#B3261E]">{err}</p>}
        <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? "Entrando" : "Entrar"}</button>
      </form>
      {step === "senha" ? (
        <Link href="/aluno/recuperar" className="mt-5 block text-center text-[15px] underline underline-offset-2">Esqueci minha senha</Link>
      ) : (
        <GoogleLogin next={next} label="Entrar com Google" />
      )}
      <p className="mt-7 text-center text-[16px]">
        Ainda não tem conta? <Link href={signup} className="font-semibold underline underline-offset-2">Criar conta</Link>
      </p>
    </AuthCard>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Entrar />
    </Suspense>
  );
}
