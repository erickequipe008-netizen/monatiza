"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, UserRound } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { StudentCourse, StudentPlan } from "@/lib/school";

export type Payment = { id: number; kind: string; description: string | null; amount_cents: number | null; refunded_at: string | null; created_at: string };
type Data = { plan: StudentPlan; courses: StudentCourse[]; last: number | null; payments: Payment[] };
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
      className="flex shrink-0 items-center justify-center rounded-full bg-[#FFD84A] font-bold text-[#14211D]"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {nameOf(user).charAt(0).toUpperCase()}
    </span>
  );
}

const NAV = [
  { href: "/aluno", label: "Meus cursos", Icon: BookOpen },
  { href: "/aluno/explorar", label: "Explorar", Icon: Compass },
  { href: "/aluno/conta", label: "Conta", Icon: UserRound },
];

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-[16px] text-[#46534E]">
        {err ? (
          <>
            <p role="alert">{err}</p>
            <button onClick={reload} className="font-semibold text-[#143D33] underline underline-offset-4">Tentar de novo</button>
          </>
        ) : (
          <p>Carregando</p>
        )}
      </div>
    );

  return (
    <StudentCtx.Provider value={{ ...data, user, reload, refreshUser }}>
      <header className="bg-[#143D33] text-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-10 px-5 md:px-8">
          <Link href="/aluno" className="text-[18px] font-bold tracking-[-0.02em]">Escola de Negócios</Link>
          <nav className="hidden h-full gap-7 md:flex">
            {NAV.slice(0, 2).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname === n.href ? "page" : undefined}
                className={`flex h-full items-center border-b-[3px] pt-[3px] text-[15px] font-medium ${pathname === n.href ? "border-[#FFD84A]" : "border-transparent text-white/75 hover:text-white"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <Link href="/aluno/conta" className="ml-auto flex items-center gap-2.5 text-[15px] font-medium" aria-label="Conta">
            <span className="hidden max-w-[160px] truncate md:block">{nameOf(user).split(" ")[0]}</span>
            <StudentPhoto user={user} size={34} />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 pb-28 pt-8 md:px-8 md:pb-20 md:pt-12">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#DDE4E1] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-[12px] ${pathname === href ? "font-semibold text-[#143D33]" : "text-[#5E6B66]"}`}
          >
            <Icon size={22} strokeWidth={pathname === href ? 2.4 : 1.8} />
            {label}
          </Link>
        ))}
      </nav>
    </StudentCtx.Provider>
  );
}
