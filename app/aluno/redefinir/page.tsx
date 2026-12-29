"use client";

import Link from "next/link";
import AuthCard, { Field, primaryBtn } from "@/components/escola/AuthCard";
import { useNewPassword } from "@/lib/useRecover";

export default function RedefinirPage() {
  const f = useNewPassword("escola");
  if (f.expired)
    return (
      <AuthCard title="Link vencido" subtitle="Este link já foi usado ou venceu. Peça um novo para continuar.">
        <Link href="/aluno/recuperar" className={`${primaryBtn} w-full`}>Pedir novo link</Link>
      </AuthCard>
    );
  return (
    <AuthCard title="Criar nova senha" subtitle="Use 6 caracteres ou mais.">
      <form onSubmit={f.submit} className="space-y-4">
        <Field label="Nova senha" type="password" autoComplete="new-password" required value={f.password} onChange={(e) => f.setPassword(e.target.value)} />
        <Field label="Repita a nova senha" type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => f.setConfirm(e.target.value)} />
        {f.error && <p role="alert" className="text-[15px] text-[#B3261E]">{f.error}</p>}
        <button disabled={f.busy || !f.ready} className={`${primaryBtn} w-full`}>{f.busy ? "Salvando" : "Salvar nova senha"}</button>
      </form>
    </AuthCard>
  );
}
