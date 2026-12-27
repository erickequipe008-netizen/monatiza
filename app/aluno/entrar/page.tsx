"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import AuthCard, { Field, primaryBtn } from "@/components/escola/AuthCard";
import { safeNext } from "@/lib/school";

function Entrar() {
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && window.location.replace(next));
  }, [next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (!error) return window.location.replace(next);
    setBusy(false);
    setErr(/confirm/i.test(error.message) ? "Confirme seu e-mail pelo link que enviamos e tente de novo." : "E-mail ou senha incorretos.");
  }

  return (
    <AuthCard
      title="Entrar"
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link href={`/aluno/cadastro?next=${encodeURIComponent(next)}`} className="font-semibold text-[#143D33] underline underline-offset-4">
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Senha" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p role="alert" className="text-[15px] text-[#B3261E]">{err}</p>}
        <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? "Entrando" : "Entrar"}</button>
        <Link href="/aluno/recuperar" className="block text-center text-[15px] text-[#46534E] underline underline-offset-4">
          Esqueci minha senha
        </Link>
      </form>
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
