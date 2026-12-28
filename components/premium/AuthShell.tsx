"use client";

import { useId, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { appFont } from "@/components/premium/appFont";

/** Tema escolhido no app (claro ou escuro). No servidor: escuro, o padrão. */
const useLight = () =>
  useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem("app_theme") === "light",
    () => false
  );

export const authBtn =
  "flex h-12 w-full items-center justify-center rounded-full bg-[var(--mz-accent)] text-[15px] font-bold text-[var(--mz-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-60";

/** Base das telas de entrada do app: entrar, criar conta e senha. */
export default function AuthShell({ title, tab, next, children }: { title: string; tab?: "login" | "cadastro"; next?: string; children: React.ReactNode }) {
  const light = useLight();
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <main className={`${appFont.className} app-shell flex min-h-screen flex-col items-center bg-[#0a0a0c] px-5 pb-10 pt-8 text-zinc-100 sm:pt-[max(32px,9vh)] ${light ? "pro-light" : ""}`}>
      <div className="w-full max-w-[380px]">
        <Link href="/" className="mx-auto block w-fit text-[26px] font-extrabold tracking-tight text-zinc-100" aria-label="Monatiza, página inicial">monatiza</Link>
        {tab ? (
          <>
            <h1 className="sr-only">{title}</h1>
            <nav aria-label="Entrar ou criar conta" className="mt-8 grid grid-cols-2 border-b border-white/10 text-center text-[15px] font-semibold">
              {([["login", "Entrar"], ["cadastro", "Criar conta"]] as const).map(([k, label]) => (
                <Link key={k} href={`/painel/${k}${q}`} aria-current={tab === k ? "page" : undefined} className={`relative py-3 transition-colors ${tab === k ? "text-zinc-100" : "text-zinc-400 hover:text-zinc-200"}`}>
                  {label}
                  {tab === k && <span aria-hidden className="absolute inset-x-6 -bottom-px h-[3px] rounded-full bg-[var(--mz-red)]" />}
                </Link>
              ))}
            </nav>
          </>
        ) : (
          <h1 className="mt-9 text-[24px] font-bold tracking-tight text-zinc-100">{title}</h1>
        )}
        <div className="mt-7">{children}</div>
      </div>
    </main>
  );
}

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & { label: string; hint?: string; prefix?: string; side?: React.ReactNode };

/** Campo com nome sempre visível; senha ganha o botão de mostrar. */
export function AuthField({ label, hint, prefix, side, type = "text", ...input }: FieldProps) {
  const id = useId();
  const [show, setShow] = useState(false);
  const secret = type === "password";
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
        <label htmlFor={id} className="font-semibold text-zinc-200">{label}</label>
        {side}
      </div>
      <div className="relative">
        {prefix && <span aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-[16px] text-zinc-400">{prefix}</span>}
        <input
          id={id}
          type={secret && show ? "text" : type}
          aria-describedby={hint ? `${id}-dica` : undefined}
          {...input}
          className={`h-12 w-full rounded-2xl border border-white/15 bg-white/[0.05] text-[16px] text-zinc-100 outline-none transition-colors focus:border-[var(--mz-accent)] ${prefix ? "pl-9" : "pl-4"} ${secret ? "pr-12" : "pr-4"}`}
        />
        {secret && (
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Ocultar senha" : "Mostrar senha"} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-zinc-400 hover:text-zinc-200">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-dica`} className="mt-1.5 text-[13px] text-zinc-400">{hint}</p>}
    </div>
  );
}

export const AuthError = ({ children }: { children: string }) =>
  children ? <p role="alert" className="text-[14px] font-medium leading-snug text-[var(--mz-red-text)]">{children}</p> : null;

export const AuthOr = () => (
  <div className="my-6 flex items-center gap-3 text-[13px] text-zinc-400">
    <span className="h-px flex-1 bg-current opacity-25" />ou com e-mail<span className="h-px flex-1 bg-current opacity-25" />
  </div>
);
