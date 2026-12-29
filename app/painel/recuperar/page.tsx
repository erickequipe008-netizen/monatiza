"use client";

import Link from "next/link";
import AuthShell, { AuthError, AuthField, authBtn } from "@/components/premium/AuthShell";
import { useAskReset } from "@/lib/useRecover";

// Recuperação de senha do app: envia o link para criar uma nova.
export default function RecuperarPage() {
  const f = useAskReset("app");
  const back = <Link href="/painel/login" className="mt-6 block text-center text-[14px] font-semibold text-zinc-400 hover:text-zinc-200">Voltar para entrar</Link>;

  if (f.sent)
    return (
      <AuthShell title="Confira seu e-mail">
        <p className="-mt-3 text-[15px] leading-relaxed text-zinc-300">Se <b className="text-zinc-100">{f.email}</b> tiver uma conta, o link para criar uma nova senha chega em alguns minutos. Veja também o spam.</p>
        {back}
      </AuthShell>
    );

  return (
    <AuthShell title="Recuperar senha">
      <form onSubmit={f.submit} className="space-y-5">
        <AuthField label="E-mail da conta" type="email" autoComplete="email" required value={f.email} onChange={(e) => f.setEmail(e.target.value)} hint="Você recebe um link para criar uma nova senha." />
        <AuthError>{f.error}</AuthError>
        <button type="submit" disabled={f.busy} className={authBtn}>{f.busy ? "Enviando" : "Enviar link"}</button>
      </form>
      {back}
    </AuthShell>
  );
}
