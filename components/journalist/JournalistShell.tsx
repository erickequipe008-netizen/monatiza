"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, FileText, CreditCard, Plus, LogOut, UserRound, Mail, Phone, Bell, GraduationCap } from "lucide-react";
import { useColumnistMessages } from "@/lib/columnistMessages";
import PlanLockScreen from "@/components/journalist/PlanLockScreen";
import { supabase } from "@/lib/supabase/client";
import { isAdminUser, ADMIN_HOME, rememberAdminAccess } from "@/lib/admin";
import TutorialModal from "@/components/journalist/TutorialModal";
import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, supportWhatsAppUrl } from "@/lib/support";

const NAV = [
  { label: "Início", href: "/dashboard", icon: Home },
  { label: "Publicações", href: "/dashboard/publicacoes", icon: FileText },
  { label: "Avisos", href: "/dashboard/avisos", icon: Bell },
  { label: "Cursos", href: "/dashboard/cursos", icon: GraduationCap },
  { label: "Créditos", href: "/dashboard/creditos", icon: CreditCard },
  { label: "Perfil", href: "/dashboard/perfil", icon: UserRound },
];

// Barra de abas do mobile (o item central "Publicar" fica em destaque).
const MOBILE_TABS: { label: string; href: string; icon: typeof Home; center?: boolean }[] = [
  { label: "Início", href: "/dashboard", icon: Home },
  { label: "Matérias", href: "/dashboard/publicacoes", icon: FileText },
  { label: "Publicar", href: "/dashboard/novo", icon: Plus, center: true },
  { label: "Cursos", href: "/dashboard/cursos", icon: GraduationCap },
  { label: "Perfil", href: "/dashboard/perfil", icon: UserRound },
];


export default function JournalistShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [credits, setCredits] = useState(0);
  const [checking, setChecking] = useState(true);
  // assinatura em atraso ou cancelada → painel travado
  const [locked, setLocked] = useState<"past_due" | "canceled" | null>(null);
  const { unread } = useColumnistMessages();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      // a conta do painel central nunca deve cair no painel de colunista
      if (await isAdminUser(user)) {
        const { data: s } = await supabase.auth.getSession();
        if (s.session) rememberAdminAccess(s.session.access_token);
        router.replace(ADMIN_HOME);
        return;
      }
      const { data: c } = await supabase
        .from("journalist_credits")
        .select("balance")
        .eq("journalist_id", user.id)
        .maybeSingle();
      setCredits(c?.balance ?? 0);
      const { data: plan } = await supabase.from("columnist_plans").select("status").eq("user_id", user.id).maybeSingle();
      if (plan?.status === "past_due" || plan?.status === "canceled") setLocked(plan.status);
      setChecking(false);
    })();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#f4f4f2] flex items-center justify-center text-sm text-[#8a8b91]">
        Carregando…
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#f4f4f2] text-[#1b1b1d] antialiased"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" }}
    >
      <header className="sticky top-0 z-40 bg-[#1b1b1b] text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/dashboard" className="flex items-baseline gap-2 shrink-0">
              <span className="font-serif font-black text-[22px] tracking-tight leading-none">monatiza</span>
              <span className="hidden sm:inline text-[12px] font-medium text-white/50">Colunistas</span>
            </Link>
            <nav className={`hidden items-center gap-1 ${locked ? "" : "md:flex"}`}>
              {NAV.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 h-9 px-3 rounded-full text-[14px] transition ${
                      active ? "bg-white/[0.12] text-white" : "text-white/60 hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    <Icon size={15} />
                    {item.label}
                    {item.href === "/dashboard/avisos" && unread > 0 && (
                      <span className="ml-0.5 min-w-[18px] rounded-full bg-[#E0263B] px-1.5 text-center text-[11px] font-bold leading-[18px] text-white">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!locked && (
            <>
            {/* Avisos — no celular fica como sino no topo (créditos também ficam aqui) */}
            <Link
              href="/dashboard/avisos"
              aria-label={unread > 0 ? `Avisos (${unread} novos)` : "Avisos"}
              className="relative md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/[0.08]"
            >
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 min-w-[17px] rounded-full bg-[#E0263B] px-1 text-center text-[10px] font-bold leading-[17px] text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/creditos"
              className="h-9 inline-flex md:hidden min-[1440px]:inline-flex items-center text-[13px] text-white/80 bg-white/[0.08] hover:bg-white/[0.14] px-3.5 rounded-full transition"
              title="Seus créditos"
            >
              {credits} créd.
            </Link>
            <Link
              href="/dashboard/novo"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 bg-[#E0263B] px-4 rounded-full text-[14px] font-semibold hover:bg-[#c81f33] transition"
            >
              <Plus size={15} />
              Nova publicação
            </Link>
            </>
            )}
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[14px] text-white/60 hover:text-white hover:bg-white/[0.06] transition"
              title="Sair"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <TutorialModal />

      {/* Conteúdo — padding extra embaixo no mobile para não ficar sob a barra de abas */}
      <div className={locked ? "" : "pb-24 sm:pb-0"}>
        {locked ? <PlanLockScreen status={locked} /> : children}

        {/* Suporte ao colunista (a tela inicial já traz o cartão de suporte ao lado) */}
        <footer className={`mt-6 ${pathname === "/dashboard" || pathname === "/dashboard/cursos" ? "hidden" : ""}`}>
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 flex flex-col sm:flex-row items-center sm:justify-between gap-3 text-center sm:text-left border-t border-black/[0.06]">
            <p className="text-[13px] text-[#8a8b91]">Suporte ao colunista · Redação Monatiza</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-2 h-9 rounded-full bg-white px-4 text-[13px] font-medium text-[#1b1b1d] hover:bg-[#ecebe8] transition"
              >
                <Mail size={14} /> {SUPPORT_EMAIL}
              </a>
              <a
                href={supportWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-9 rounded-full bg-white px-4 text-[13px] font-medium text-[#1b1b1d] hover:bg-[#ecebe8] transition"
              >
                <Phone size={14} /> {SUPPORT_PHONE_DISPLAY}
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Barra de abas fixa — apenas no mobile */}
      <nav className={`${locked ? "hidden" : "sm:hidden"} fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-black/[0.06] pb-[env(safe-area-inset-bottom)]`}>
        <div className="grid grid-cols-5 items-end">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
            if (item.center) {
              return (
                <Link key={item.href} href={item.href} className="flex flex-col items-center justify-end -mt-4" aria-label={item.label}>
                  <span className="flex items-center justify-center w-12 h-12 rounded-full bg-[#E0263B] text-white shadow-lg shadow-[#E0263B]/30">
                    <Icon size={22} />
                  </span>
                  <span className="text-[10px] font-semibold text-zinc-500 mt-0.5 mb-1">{item.label}</span>
                </Link>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2.5 ${active ? "text-[#1b1b1d]" : "text-[#8a8b91]"}`}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                <span className={`text-[10px] ${active ? "font-bold" : "font-medium"}`}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
