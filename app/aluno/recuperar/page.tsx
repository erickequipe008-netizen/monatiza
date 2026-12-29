"use client";

import Link from "next/link";
import AuthCard, { Field, primaryBtn } from "@/components/escola/AuthCard";
import { useAskReset } from "@/lib/useRecover";

export default function RecuperarPage() {
  const f = useAskReset("escola");
  return (
    <AuthCard title="Recuperar senha">
      {f.sent ? (
        <p className="text-[16px] leading-relaxed text-[#444746]">Se {f.email} tiver uma conta, o link para criar uma nova senha chega em alguns minutos. Veja também o spam.</p>
      ) : (
        <form onSubmit={f.submit} className="space-y-4">
          <Field label="E-mail da conta" type="email" autoComplete="email" required value={f.email} onChange={(e) => f.setEmail(e.target.value)} />
          {f.error && <p role="alert" className="text-[15px] text-[#B3261E]">{f.error}</p>}
          <button disabled={f.busy} className={`${primaryBtn} w-full`}>{f.busy ? "Enviando" : "Enviar link"}</button>
        </form>
      )}
      <Link href="/aluno/entrar" className="mt-6 block text-center text-[15px] underline underline-offset-2">Voltar para entrar</Link>
    </AuthCard>
  );
}
