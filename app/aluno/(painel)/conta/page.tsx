"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { uploadMedia } from "@/lib/premium/upload";
import { Field, primaryBtn as big } from "@/components/escola/AuthCard";
import PaymentReturn from "@/components/escola/PaymentReturn";
import { leaveSchool, nameOf, schoolApi, StudentPhoto, useStudent } from "@/components/escola/StudentShell";
import { brl, dateBR, SCHOOL_PLANS } from "@/lib/school";

type Note = { ok: boolean; text: string } | null;
const Msg = ({ n }: { n: Note }) => (n ? <p role="status" className={`text-[13.5px] ${n.ok ? "text-[#1F1F1F]" : "text-[#B3261E]"}`}>{n.text}</p> : null);
const primaryBtn = `${big} !h-9 !px-4 !text-[13.5px]`;
const quiet = "text-[13.5px] font-medium underline underline-offset-4 disabled:opacity-50";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid max-w-[760px] gap-3 border-t border-[#E1E3E1] py-6 md:grid-cols-[180px_1fr] md:gap-8">
      <h2 className="text-[17px]">{title}</h2>
      <div className="max-w-[380px]">{children}</div>
    </section>
  );
}

export default function ContaPage() {
  return (
    <>
      <PaymentReturn />
      <h1 className="mb-4 text-[26px] md:pt-3">Conta</h1>
      <Section title="Perfil"><Perfil /></Section>
      <Section title="E-mail"><Email /></Section>
      <Section title="Senha"><Senha /></Section>
      <Historico />
      <Section title="Assinatura"><Plano /></Section>
      <Pagamentos />
      <div className="px-2 py-5">
        <button
          onClick={leaveSchool}
          className={quiet}
        >
          Sair da conta
        </button>
      </div>
    </>
  );
}

function Perfil() {
  const { user, refreshUser } = useStudent();
  const [name, setName] = useState(nameOf(user));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const file = useRef<HTMLInputElement>(null);

  async function save(data: Record<string, string>, text: string) {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data });
    if (!error) await refreshUser();
    setBusy(false);
    setNote(error ? { ok: false, text: "Não foi possível salvar. Tente de novo." } : { ok: true, text });
  }

  async function photo(f?: File) {
    if (file.current) file.current.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return setNote({ ok: false, text: "Escolha uma imagem." });
    if (f.size > 5 * 1024 * 1024) return setNote({ ok: false, text: "Escolha uma imagem de até 5 MB." });
    setBusy(true);
    const { url } = await uploadMedia(f, "avatars");
    if (!url) {
      setBusy(false);
      return setNote({ ok: false, text: "Não foi possível enviar a foto. Tente de novo." });
    }
    await save({ avatar_url: url }, "Foto atualizada.");
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) save({ name: name.trim().slice(0, 80) }, "Nome salvo.");
      }}
    >
      <div className="flex items-center gap-5">
        <StudentPhoto user={user} size={52} />
        <button type="button" disabled={busy} onClick={() => file.current?.click()} className={quiet}>Trocar foto</button>
        <input ref={file} type="file" accept="image/*" aria-label="Foto de perfil" className="hidden" onChange={(e) => photo(e.target.files?.[0])} />
      </div>
      <Field label="Nome" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      <button disabled={busy} className={primaryBtn}>Salvar nome</button>
      <Msg n={note} />
    </form>
  );
}

function Email() {
  const { user, refreshUser } = useStudent();
  const [step, setStep] = useState<"idle" | "new" | "code">("idle");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    if (step === "new") {
      const { ok, json } = await schoolApi("/api/account/send-code", { purpose: "email" });
      setBusy(false);
      if (!ok) return setNote({ ok: false, text: json.error || "Não foi possível enviar o código." });
      return setStep("code");
    }
    const { ok, json } = await schoolApi("/api/account/verify-code", { purpose: "email", code: code.trim(), payload: { email: email.trim() } });
    if (ok) {
      await supabase.auth.refreshSession();
      await refreshUser();
      setStep("idle");
      setEmail("");
      setCode("");
    }
    setBusy(false);
    setNote(ok ? { ok: true, text: "E-mail atualizado." } : { ok: false, text: json.error || "Não foi possível trocar o e-mail." });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="break-all text-[14px]">{user.email}</p>
      {step === "idle" && <button type="button" onClick={() => { setStep("new"); setNote(null); }} className={quiet}>Trocar e-mail</button>}
      {step === "new" && <Field label="Novo e-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
      {step === "code" && <Field label={`Código enviado para ${user.email}`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} />}
      {step !== "idle" && (
        <div className="flex items-center gap-6">
          <button disabled={busy} className={primaryBtn}>{step === "new" ? "Enviar código" : "Trocar e-mail"}</button>
          <button type="button" onClick={() => { setStep("idle"); setNote(null); }} className={quiet}>Voltar</button>
        </div>
      )}
      <Msg n={note} />
    </form>
  );
}

function Senha() {
  const { user } = useStudent();
  const [now, setNow] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 6) return setNote({ ok: false, text: "Use uma senha com pelo menos 6 caracteres." });
    setBusy(true);
    const { error: wrong } = await supabase.auth.signInWithPassword({ email: user.email!, password: now });
    const { error } = wrong ? { error: wrong } : await supabase.auth.updateUser({ password: next });
    setBusy(false);
    if (wrong) return setNote({ ok: false, text: "A senha atual não confere." });
    if (error) return setNote({ ok: false, text: "Não foi possível trocar a senha. Escolha uma diferente da atual." });
    setNow("");
    setNext("");
    setNote({ ok: true, text: "Senha atualizada." });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Senha atual" type="password" autoComplete="current-password" required value={now} onChange={(e) => setNow(e.target.value)} />
      <Field label="Nova senha" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} />
      <div className="flex flex-wrap items-center gap-6">
        <button disabled={busy} className={primaryBtn}>Trocar senha</button>
        <Link href="/aluno/recuperar" className={quiet}>Esqueci a atual</Link>
      </div>
      <Msg n={note} />
    </form>
  );
}

function Plano() {
  const { plan, reload } = useStudent();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const until = plan.until ? dateBR(plan.until) : "";
  const late = plan.status === "past_due";

  async function act(action: "cancelar" | "reativar" | "cartao") {
    setBusy(true);
    setNote(null);
    const { ok, json } = await schoolApi<{ url?: string }>("/api/escola/assinatura", { action });
    if (ok && json.url) return window.location.assign(json.url);
    if (ok) await reload();
    setBusy(false);
    setAsking(false);
    if (!ok) return setNote({ ok: false, text: json.error || "Não foi possível concluir." });
    setNote({ ok: true, text: action === "cancelar" ? "Plano cancelado." : "Plano reativado." });
  }

  if (!plan.active && !late)
    return (
      <div className="space-y-4">
        <p className="text-[14px]">{plan.plan ? "Seu plano terminou." : "Você ainda não tem um plano."}</p>
        <Link href="/escola#planos" className={quiet}>Conhecer os planos</Link>
        <Msg n={note} />
      </div>
    );

  if (plan.plan === "anual")
    return (
      <div className="space-y-1.5">
        <p className="text-[15px] font-semibold">Anual</p>
        <p className="text-[14px] text-[#444746]">Vale até {until}. Não renova sozinho.</p>
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <p className="text-[15px] font-semibold">Mensal, {brl(SCHOOL_PLANS.mensal.charge)}</p>
        <p className="text-[14px] text-[#444746]">
          {late ? "O último pagamento não foi aprovado. Troque o cartão para voltar às aulas." : plan.canceling ? `Cancelado. Você tem acesso até ${until}.` : `Próxima cobrança em ${until}.`}
        </p>
      </div>
      {asking ? (
        <div className="rounded-2xl bg-[#F0F4F9] p-5">
          <p className="text-[14px] leading-snug">{late ? "Cancelar o plano agora?" : `Cancelar o plano? Suas aulas continuam abertas até ${until} e não haverá nova cobrança.`}</p>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <button disabled={busy} onClick={() => act("cancelar")} className={`${primaryBtn} !bg-[#B3261E]`}>{busy ? "Cancelando" : "Cancelar plano"}</button>
            <button disabled={busy} onClick={() => setAsking(false)} className={quiet}>Manter plano</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {plan.canceling ? (
            <button disabled={busy} onClick={() => act("reativar")} className={primaryBtn}>Reativar plano</button>
          ) : (
            <>
              {late ? (
                <button disabled={busy} onClick={() => act("cartao")} className={primaryBtn}>Trocar cartão</button>
              ) : (
                <>
                  <Link href="/aluno/assinar?plano=anual" className={quiet}>Mudar para o anual</Link>
                  <button disabled={busy} onClick={() => act("cartao")} className={quiet}>Trocar cartão</button>
                </>
              )}
              <button disabled={busy} onClick={() => setAsking(true)} className={quiet}>Cancelar plano</button>
            </>
          )}
        </div>
      )}
      <Msg n={note} />
    </div>
  );
}

function Historico() {
  const { completions, certificates } = useStudent();
  if (!completions.length) return null;
  return (
    <Section title="Histórico">
      <ul className="space-y-3 text-[14px]">
        {completions.map((c) => {
          const cert = certificates.find((x) => x.course_title === c.course_title);
          return (
            <li key={c.course_title + c.completed_at} className="flex items-baseline justify-between gap-6">
              <span>{c.course_title}<span className="block text-[14px] text-[#5F6368]">Concluído em {dateBR(c.completed_at)}</span></span>
              {cert && <Link href={`/certificado/${cert.code}`} target="_blank" className={quiet}>Certificado</Link>}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Pagamentos() {
  const { payments } = useStudent();
  if (!payments.length) return null;
  return (
    <Section title="Pagamentos">
      <ul className="space-y-3 text-[14px]">
        {payments.map((p) => (
          <li key={p.id} className="flex items-baseline justify-between gap-6">
            <span>
              {p.description}
              <span className="block text-[14px] text-[#5F6368]">{dateBR(p.created_at)}</span>
            </span>
            <span className="shrink-0 text-right tabular-nums">
              {brl(p.amount_cents || 0)}
              {p.refunded_at && <span className="block text-[14px] text-[#5F6368]">Devolvido</span>}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
