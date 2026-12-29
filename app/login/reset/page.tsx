"use client";

import Link from "next/link";
import { Mail } from "lucide-react";
import AuthShell, { authIcon, authInput, authPrimary } from "@/components/auth/AuthShell";
import { useAskReset } from "@/lib/useRecover";

export default function RecuperarColunistaPage() {
  const f = useAskReset("colunista");
  return (
    <AuthShell
      title={f.sent ? "Confira seu e-mail" : "Recuperar senha"}
      subtitle={f.sent ? `Se ${f.email} tiver uma conta, o link para criar uma nova senha chega em alguns minutos. Veja também o spam.` : "Enviamos um link para você criar uma nova senha."}
    >
      {!f.sent && (
        <form onSubmit={f.submit} className="space-y-4">
          {f.error && <div role="alert" className="rounded-2xl bg-[#fdecea] px-4 py-3 text-[14px] text-[#a3192a]">{f.error}</div>}
          <div className="relative">
            <Mail className={authIcon} />
            <input type="email" aria-label="E-mail da conta" placeholder="E-mail da conta" autoComplete="email" required value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={authInput} />
          </div>
          <button type="submit" disabled={f.busy} className={authPrimary}>{f.busy ? "Enviando" : "Enviar link"}</button>
        </form>
      )}
      <Link href="/login" className="mt-6 block text-center text-[14px] font-medium text-[#5a5b61] hover:text-[#1b1b1d]">Voltar para entrar</Link>
    </AuthShell>
  );
}
