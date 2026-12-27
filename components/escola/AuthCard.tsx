"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { SUPPORT_EMAIL } from "@/lib/support";

export const inputCls =
  "h-11 w-full rounded-md border border-[#C9CCD0] bg-white px-4 text-[16px] text-[#0F0F0F] outline-none placeholder:text-[#6B7075] focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F]";
export const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#0F0F0F] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#33363A] disabled:opacity-50";

export const Logo = () => (
  <Link href="/escola" className="flex flex-col leading-none">
    <span className="font-serif text-[27px] font-black tracking-tight">monatiza</span>
    <span className="mt-1 text-[12.5px] font-medium text-[#5B6065]">Escola de Negócios</span>
  </Link>
);

/** Moldura das telas de entrar, criar conta e recuperar senha. */
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const link = "underline underline-offset-2";
  return (
    <main className="grid min-h-screen bg-white text-[#0F0F0F] md:grid-cols-2">
      <div className="mx-auto flex w-full max-w-[560px] flex-col px-6 py-8 md:px-6 md:py-10">
        <div className="flex items-center justify-between">
          <Logo />
          <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex h-8 items-center gap-1.5 rounded border border-[#C9CCD0] px-2.5 text-[14px] text-[#44484C] hover:border-[#0F0F0F]"><CircleHelp size={15} /> Ajuda</a>
        </div>
        <div className="py-14 md:my-auto md:py-10">
          <h1 className="text-[28px]">{title}</h1>
          {subtitle && <p className="mt-3 text-[16px]">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-auto flex flex-wrap justify-center gap-x-5 gap-y-1 text-[14px]">
          <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>Suporte</a>
          <Link href="/termos" className={link}>Termos de uso</Link>
          <Link href="/privacy" className={link}>Política de privacidade</Link>
        </p>
      </div>
      <div className="relative hidden md:block">
        <Image src="/escola/login.jpg" alt="" fill priority sizes="50vw" className="object-cover object-[50%_25%]" />
      </div>
    </main>
  );
}

export function Field({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-[16px]">
      {label}
      <input {...p} className={`${inputCls} mt-1.5`} />
    </label>
  );
}

/** "ou" + entrar com a conta do Google. */
export function GoogleLogin({ next, label }: { next: string; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <div className="my-5 flex items-center gap-6 text-[16px] text-[#5B6065]"><span className="h-px flex-1 bg-[#D5D8DB]" />ou<span className="h-px flex-1 bg-[#D5D8DB]" /></div>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
          if (error) setBusy(false);
        }}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-md bg-[#F2F2F0] text-[16px] font-semibold hover:bg-[#E7E7E4] disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.3-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z" />
        </svg>
        {label}
      </button>
    </>
  );
}
