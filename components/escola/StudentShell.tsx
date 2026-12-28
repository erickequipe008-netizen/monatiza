"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BookOpen, Compass, House, LogOut, Menu, Route, ShoppingCart, Tag, Undo2, UserRound, X, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/escola/AuthCard";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { StudentCertificate, StudentCourse, StudentPlan, StudentTrack } from "@/lib/school";

export type Payment = { id: number; kind: string; description: string | null; amount_cents: number | null; refunded_at: string | null; created_at: string };
type Data = { plan: StudentPlan; courses: StudentCourse[]; last: number | null; payments: Payment[]; tracks: StudentTrack[]; certificates: StudentCertificate[]; completions: { course_title: string; completed_at: string }[] };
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
    <span className="block shrink-0 overflow-hidden rounded-full bg-[#F2F2F0]" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" referrerPolicy="no-referrer" className="block !h-full !w-full !max-w-none object-cover object-[50%_20%]" />
    </span>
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
  { href: "/aluno/cursos", label: "Meus cursos", Icon: BookOpen },
  { href: "/aluno/explorar", label: "Explorar cursos", Icon: Compass },
  { href: "/aluno/planos", label: "Planos e preços", Icon: Tag },
  { href: "/aluno/trilhas", label: "Trilhas", Icon: Route },
  { href: "/aluno/certificados", label: "Certificados", Icon: Award },
  { href: "/aluno/compras", label: "Minhas compras", Icon: ShoppingCart },
  { href: "/aluno/reembolsos", label: "Reembolsos", Icon: Undo2 },
  { href: "/aluno/conta", label: "Minha conta", Icon: UserRound },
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
  const [side, setSide] = useState(true); // computador: menu aberto ou recolhido
  const [drawer, setDrawer] = useState(false); // celular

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

  // curso que o aluno ainda não tem fica em "Explorar cursos"
  const at = Number(pathname.match(/^\/aluno\/curso\/(\d+)/)?.[1]);
  const courseTab = at ? (data.courses.find((c) => c.id === at)?.open ? "/aluno/cursos" : "/aluno/explorar") : null;

  return (
    <StudentCtx.Provider value={{ ...data, user, reload, refreshUser }}>
      <header className="sticky top-0 z-40 flex h-[68px] items-center gap-5 border-b border-[#DFE1E3] bg-white px-4 md:px-6">
        <button
          onClick={() => (window.innerWidth < 1024 ? setDrawer(true) : setSide(!side))}
          aria-label="Menu"
          className="rounded-md p-1.5 hover:bg-[#F5F5F4]"
        >
          <Menu size={22} />
        </button>
        <Logo />
        <Link href="/aluno/explorar" className="ml-auto hidden h-11 items-center rounded-md bg-[#0F0F0F] px-5 text-[15px] font-semibold text-white hover:bg-[#33363A] sm:inline-flex">Explorar cursos</Link>
        <Link href="/aluno/conta" aria-label="Minha conta" className="max-sm:ml-auto"><StudentPhoto user={user} size={38} /></Link>
      </header>
      <div className="flex">
        {drawer && <button aria-label="Fechar menu" onClick={() => setDrawer(false)} className="fixed inset-0 z-50 bg-black/45 lg:hidden" />}
        <nav
          aria-label="Painel do aluno"
          className={`fixed inset-y-0 left-0 z-50 w-[300px] max-w-[86vw] overflow-y-auto border-r border-[#DFE1E3] bg-white p-3 transition-transform duration-200 motion-reduce:transition-none lg:sticky lg:top-[68px] lg:z-0 lg:h-[calc(100vh-68px)] lg:shrink-0 lg:transition-none ${drawer ? "" : "max-lg:invisible max-lg:-translate-x-full"} ${side ? "" : "lg:hidden"}`}
        >
          <div className="mb-3 flex items-center justify-between px-2 pt-1 lg:hidden">
            <Logo />
            <button aria-label="Fechar" onClick={() => setDrawer(false)} className="rounded-md p-1.5 hover:bg-[#F5F5F4]"><X size={22} /></button>
          </div>
          {NAV.map(({ href, label, Icon }) => {
            const on = pathname === href || href === courseTab || (href === "/aluno/trilhas" && pathname.startsWith("/aluno/trilha/"));
            return (
              <Link key={href} href={href} onClick={() => setDrawer(false)} aria-current={on ? "page" : undefined} className={`flex min-h-[54px] items-center gap-4 rounded-md px-3 text-[16px] leading-tight ${on ? "bg-[#F5F5F4] font-medium" : "hover:bg-[#F9F9F8]"}`}>
                <Icon size={22} strokeWidth={1.6} className="shrink-0" /> {label}
              </Link>
            );
          })}
          <button onClick={leaveSchool} className="flex min-h-[54px] w-full items-center gap-4 rounded-md px-3 text-left text-[16px] hover:bg-[#F9F9F8]"><LogOut size={22} strokeWidth={1.6} /> Sair</button>
        </nav>
        <main className="esc-panel min-h-[calc(100vh-68px)] min-w-0 flex-1 px-4 py-6 md:px-7">{children}</main>
      </div>
    </StudentCtx.Provider>
  );
}
