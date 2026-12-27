"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, House, LogOut, UserRound, type LucideIcon } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { StudentCertificate, StudentCourse, StudentPlan, StudentTrack } from "@/lib/school";

export type Payment = { id: number; kind: string; description: string | null; amount_cents: number | null; refunded_at: string | null; created_at: string };
type Data = { plan: StudentPlan; courses: StudentCourse[]; last: number | null; activity: string[]; payments: Payment[]; tracks: StudentTrack[]; certificates: StudentCertificate[]; completions: { course_title: string; completed_at: string }[] };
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
      className="flex shrink-0 items-center justify-center rounded-full bg-[#1F1F1F] font-bold text-white"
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-[16px] text-[#444746]">
        {err ? (
          <>
            <p role="alert">{err}</p>
            <button onClick={reload} className="font-semibold text-[#1F1F1F] underline underline-offset-4">Tentar de novo</button>
          </>
        ) : (
          <p>Carregando</p>
        )}
      </div>
    );

  return (
    <StudentCtx.Provider value={{ ...data, user, reload, refreshUser }}>
      <div className="mx-auto max-w-[1240px] md:p-6">
        <div className="min-h-screen bg-white md:flex md:min-h-[calc(100vh-48px)] md:gap-8 md:rounded-[22px] md:p-4">
          {/* barra lateral (computador) */}
          <nav className="sticky top-6 hidden h-[calc(100vh-80px)] max-h-[680px] w-[64px] shrink-0 flex-col items-center rounded-[24px] bg-[#F0F4F9] py-5 md:flex">
            <Link href="/aluno" aria-label="Escola de Negócios" className="esc-display text-[22px]">EN</Link>
            <div className="mt-7 flex flex-col gap-2">
              {NAV.map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  title={label}
                  aria-current={pathname === href ? "page" : undefined}
                  className={`flex size-11 items-center justify-center rounded-full ${pathname === href ? "bg-[#D3E3FD] text-[#0B57D0]" : "text-[#444746] hover:bg-[#E1E8F0]"}`}
                >
                  <Icon size={19} strokeWidth={pathname === href ? 2.4 : 1.9} />
                </Link>
              ))}
            </div>
            <button onClick={leaveSchool} aria-label="Sair" title="Sair" className="mt-auto flex size-11 items-center justify-center rounded-full text-[#444746] hover:bg-[#E1E8F0]">
              <LogOut size={19} strokeWidth={1.9} />
            </button>
          </nav>
          <main className="esc-panel min-w-0 flex-1 px-5 pb-24 pt-6 md:px-0 md:pb-6 md:pr-5 md:pt-4">{children}</main>
        </div>
      </div>
      {/* barra de baixo (celular) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#E1E3E1] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11.5px] ${pathname === href ? "font-semibold text-[#0B57D0]" : "text-[#444746]"}`}
          >
            <Icon size={19} strokeWidth={pathname === href ? 2.4 : 1.9} />
            {label}
          </Link>
        ))}
      </nav>
    </StudentCtx.Provider>
  );
}
