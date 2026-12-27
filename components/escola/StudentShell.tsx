"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, House, LogOut, UserRound, type LucideIcon } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { StudentCourse, StudentPlan } from "@/lib/school";

export type Payment = { id: number; kind: string; description: string | null; amount_cents: number | null; refunded_at: string | null; created_at: string };
type Data = { plan: StudentPlan; courses: StudentCourse[]; last: number | null; activity: string[]; payments: Payment[] };
type Ctx = Data & { user: User; reload: () => Promise<void>; refreshUser: () => Promise<void> };

const StudentCtx = createContext<Ctx | null>(null);
export const useStudent = () => {
  const v = useContext(StudentCtx);
  if (!v) throw new Error("useStudent fora do painel");
  return v;
};

/** Chamada autenticada às rotas da Escola. */
export async function schoolApi<T = Record<string, unknown>>(url: string, body?: unknown): Promise<{ ok: boolean; json: T & { error?: string } }> {
  const { data } = await supabase.auth.getSession();
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { ok: res.ok, json: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, json: { error: "Sem conexão. Verifique a internet e tente de novo." } as T & { error?: string } };
  }
}

export const nameOf = (u: User) => ((u.user_metadata?.name || u.user_metadata?.full_name || "") as string).trim() || u.email?.split("@")[0] || "Aluno";

export function StudentPhoto({ user, size }: { user: User; size: number }) {
  const src = user.user_metadata?.avatar_url as string | undefined;
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-black font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {nameOf(user).charAt(0).toUpperCase()}
    </span>
  );
}

const NAV: { href: string; label: string; Icon: LucideIcon }[] = [
  { href: "/aluno", label: "Início", Icon: House },
  { href: "/aluno/explorar", label: "Explorar", Icon: Compass },
  { href: "/aluno/conta", label: "Conta", Icon: UserRound },
];

export async function leaveSchool() {
  await supabase.auth.signOut();
  window.location.replace("/escola");
}

/** Painel do aluno: exige login, carrega os dados uma vez e mostra o menu. */
export default function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");

  const reload = useCallback(async () => {
    const { ok, json } = await schoolApi<Data>("/api/escola/painel");
    if (ok) {
      setData(json);
      setErr("");
    } else setErr(json.error || "Não foi possível abrir o painel.");
  }, []);

  const refreshUser = useCallback(async () => {
    const { data: d } = await supabase.auth.getUser();
    if (d.user) setUser(d.user);
  }, []);

  useEffect(() => {
    const leave = () => window.location.replace(`/aluno/entrar?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    supabase.auth.getSession().then(({ data: d }) => {
      if (!d.session) return leave();
      setUser(d.session.user);
      reload();
    });
  }, [reload]);

  if (!user || !data)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-[16px] text-[#55555D]">
        {err ? (
          <>
            <p role="alert">{err}</p>
            <button onClick={reload} className="font-semibold text-[#000000] underline underline-offset-4">Tentar de novo</button>
          </>
        ) : (
          <p>Carregando</p>
        )}
      </div>
    );

  return (
    <StudentCtx.Provider value={{ ...data, user, reload, refreshUser }}>
      <div className="mx-auto max-w-[1440px] md:p-6">
        <div className="min-h-screen bg-white md:flex md:min-h-[calc(100vh-48px)] md:gap-10 md:rounded-[28px] md:p-5">
          {/* barra lateral (computador) */}
          <nav className="sticky top-6 hidden h-[calc(100vh-88px)] max-h-[860px] w-[96px] shrink-0 flex-col items-center rounded-[22px] bg-black py-7 text-white md:flex">
            <Link href="/aluno" aria-label="Escola de Negócios" className="esc-display text-[40px]">EN</Link>
            <div className="mt-10 flex flex-col gap-3">
              {NAV.map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className={`flex w-[76px] flex-col items-center gap-1.5 rounded-xl py-2.5 text-[12px] ${pathname === href ? "bg-white font-semibold text-black" : "text-white/75 hover:text-white"}`}
                >
                  <Icon size={22} strokeWidth={pathname === href ? 2.4 : 1.9} />
                  {label}
                </Link>
              ))}
            </div>
            <button onClick={leaveSchool} className="mt-auto flex w-[76px] flex-col items-center gap-1.5 py-2 text-[12px] text-white/75 hover:text-white">
              <LogOut size={21} strokeWidth={1.9} />
              Sair
            </button>
          </nav>
          <main className="min-w-0 flex-1 px-5 pb-32 pt-6 md:px-0 md:pb-6 md:pr-5 md:pt-4">{children}</main>
        </div>
      </div>
      {/* barra de baixo (celular) */}
      <nav className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex rounded-[22px] bg-black p-2 text-white md:hidden">
        {NAV.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[12px] ${pathname === href ? "bg-white font-semibold text-black" : "text-white/75"}`}
          >
            <Icon size={21} strokeWidth={pathname === href ? 2.4 : 1.9} />
            {label}
          </Link>
        ))}
      </nav>
    </StudentCtx.Provider>
  );
}
