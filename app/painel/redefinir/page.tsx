"use client";

import Link from "next/link";
import AuthShell, { AuthError, AuthField, authBtn } from "@/components/premium/AuthShell";
import { useNewPassword } from "@/lib/useRecover";

// Chegou aqui pelo link do e-mail de recuperação: define a nova senha.
export default function RedefinirPage() {
  const f = useNewPassword("app");
  if (f.expired)
    return (
      <AuthShell title="Link vencido">
        <p className="-mt-3 mb-6 text-[15px] leading-relaxed text-zinc-300">Este link já foi usado ou venceu. Peça um novo para continuar.</p>
        <Link href="/painel/recuperar" className={authBtn}>Pedir novo link</Link>
      </AuthShell>
    );
  return (
    <AuthShell title="Criar nova senha">
      <form onSubmit={f.submit} className="space-y-5">
        <AuthField label="Nova senha" type="password" autoComplete="new-password" required hint="Use 6 caracteres ou mais." value={f.password} onChange={(e) => f.setPassword(e.target.value)} />
        <AuthField label="Repita a nova senha" type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => f.setConfirm(e.target.value)} />
        <AuthError>{f.error}</AuthError>
        <button type="submit" disabled={f.busy || !f.ready} className={authBtn}>{f.busy ? "Salvando" : "Salvar nova senha"}</button>
      </form>
    </AuthShell>
  );
}
