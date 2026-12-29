"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import AuthShell, { authIcon, authInput, authPrimary } from "@/components/auth/AuthShell";
import { useNewPassword } from "@/lib/useRecover";

export default function NovaSenhaColunistaPage() {
  const f = useNewPassword("colunista");
  if (f.expired)
    return (
      <AuthShell title="Link vencido" subtitle="Este link já foi usado ou venceu. Peça um novo para continuar.">
        <Link href="/login/reset" className={`${authPrimary} flex items-center justify-center`}>Pedir novo link</Link>
      </AuthShell>
    );
  return (
    <AuthShell title="Criar nova senha" subtitle="Use 6 caracteres ou mais.">
      <form onSubmit={f.submit} className="space-y-4">
        {f.error && <div role="alert" className="rounded-2xl bg-[#fdecea] px-4 py-3 text-[14px] text-[#a3192a]">{f.error}</div>}
        <div className="relative">
          <Lock className={authIcon} />
          <input type="password" aria-label="Nova senha" placeholder="Nova senha" autoComplete="new-password" required value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={authInput} />
        </div>
        <div className="relative">
          <Lock className={authIcon} />
          <input type="password" aria-label="Repita a nova senha" placeholder="Repita a nova senha" autoComplete="new-password" required value={f.confirm} onChange={(e) => f.setConfirm(e.target.value)} className={authInput} />
        </div>
        <button type="submit" disabled={f.busy || !f.ready} className={authPrimary}>{f.busy ? "Salvando" : "Salvar nova senha"}</button>
      </form>
    </AuthShell>
  );
}
