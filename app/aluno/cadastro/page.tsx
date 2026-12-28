"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import AuthCard, { Field, GoogleLogin, primaryBtn } from "@/components/escola/AuthCard";
import { safeNext } from "@/lib/school";

function Cadastro() {
  const next = safeNext(useSearchParams().get("next"));
  const login = `/aluno/entrar?next=${encodeURIComponent(next)}`;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && window.location.replace(next));
  }, [next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (password.length < 6) return setErr("Use uma senha com pelo menos 6 caracteres.");
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() } },
    });
    if (data.session) return window.location.replace(next);
    setBusy(false);
    // e-mail repetido: o Supabase responde com erro ou com um usuário sem identidade
    if (/already|registered/i.test(error?.message || "") || data.user?.identities?.length === 0)
      return setErr("Este e-mail já tem conta. Entre com a sua senha.");
    if (error) return setErr("Não foi possível criar a conta. Confira os dados e tente de novo.");
    setSent(true);
  }

  if (sent)
    return (
      <AuthCard title="Confirme seu e-mail">
        <p className="text-[16px] leading-relaxed text-[#444746]">Enviamos um link para {email}. Abra o link e depois entre com a sua senha.</p>
        <Link href={login} className={`${primaryBtn} mt-6 w-full`}>Entrar</Link>
      </AuthCard>
    );

  return (
    <AuthCard title="Criar conta" subtitle="Preencha seus dados para começar">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome" autoComplete="name" placeholder="Digite seu nome" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="E-mail" type="email" autoComplete="email" placeholder="Digite seu e-mail" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Senha" type="password" autoComplete="new-password" placeholder="Pelo menos 6 caracteres" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p role="alert" className="text-[15px] text-[#B3261E]">{err}</p>}
        <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? "Criando conta" : "Criar conta"}</button>
      </form>
      <GoogleLogin next={next} label="Continuar com Google" />
      <p className="mt-5 text-center text-[13px] leading-relaxed text-[#5B6065]">Ao criar a conta você aceita os termos de uso e a política de privacidade.</p>
      <p className="mt-4 text-center text-[16px]">
        Já tem conta na Monatiza? <Link href={login} className="font-semibold underline underline-offset-2">Entrar</Link>
      </p>
    </AuthCard>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Cadastro />
    </Suspense>
  );
}
