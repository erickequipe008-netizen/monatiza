"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ColumnistEnterButton from "@/components/colunistas/ColumnistEnterButton";
import { useEffect, useState } from "react";

import { Menu, Search, X, ChevronRight, UserRound } from "lucide-react";

import { NAV_ITEMS } from "@/lib/categories";
import { iconFor } from "@/components/iconMap";
import { useSubscriber } from "@/components/premium/SubscriberProvider";

export default function Header() {
  const pathname = usePathname();
  const { user } = useSubscriber();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // editorias com poucas matérias ficam fora do menu (a página continua no ar)
  const [hiddenNav, setHiddenNav] = useState<string[]>([]);
  useEffect(() => {
    const KEY = "mz_editorias_ocultas";
    const cached = sessionStorage.getItem(KEY);
    if (cached) {
      try {
        const list = JSON.parse(cached) as string[];
        queueMicrotask(() => setHiddenNav(list));
        return;
      } catch {
        /* refaz a consulta */
      }
    }
    fetch("/api/editorias")
      .then((r) => r.json())
      .then((j: { hidden?: string[] }) => {
        const list = Array.isArray(j.hidden) ? j.hidden : [];
        sessionStorage.setItem(KEY, JSON.stringify(list));
        setHiddenNav(list);
      })
      .catch(() => {});
  }, []);
  const navItems = NAV_ITEMS.filter((i) => !hiddenNav.includes(i.href));

  // conta do leitor = perfil do app
  const accountHref = user ? "/app/perfil" : "/painel/login";
  const accountLabel = user ? "Meu perfil" : "Entrar ou criar conta";

  return (
    <>
      {/* animação do menu lateral */}
      <style>{`@keyframes drawerIn { from { transform: translateX(-100%); } to { transform: translateX(0); } }`}</style>

      {/* HEADER — menu, logo à esquerda, busca larga no centro e conta à direita */}
      <header className="fixed top-0 left-0 w-full z-50 bg-[#1b1b1b] text-white">
        {/* TOPO */}
        <div className="max-w-[1600px] mx-auto h-[64px] md:h-[78px] px-3 md:px-6 flex items-center gap-2 md:gap-5">
          {/* menu */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menu"
            className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-white/10 transition"
          >
            <Menu size={26} strokeWidth={2.2} />
          </button>

          {/* logo */}
          <Link href="/" className="shrink-0 mr-auto md:mr-0" aria-label="Monatiza — página inicial">
            <h1 className="text-[26px] md:text-[34px] font-serif font-black tracking-tight leading-none">monatiza</h1>
          </Link>

          {/* busca (computador) */}
          <form
            role="search"
            className="hidden md:flex flex-1 min-w-0 md:ml-6"
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQuery.trim();
              if (q) window.location.href = `/busca?q=${encodeURIComponent(q)}`;
            }}
          >
            <label className="flex w-full items-center gap-3 h-[46px] rounded-full bg-[#383838] px-5 focus-within:bg-[#444] transition">
              <Search size={18} className="text-zinc-400 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquise por notícias, negócios, tecnologia e mais"
                aria-label="Pesquisar"
                className="flex-1 min-w-0 bg-transparent text-[15px] text-white placeholder:text-zinc-400 outline-none"
              />
            </label>
          </form>

          {/* ações */}
          <div className="shrink-0 flex items-center gap-1 md:gap-2 md:ml-4">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Buscar"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-white/10 transition"
            >
              <Search size={22} />
            </button>
            {/* acesso do colunista em todas as páginas */}
            <ColumnistEnterButton className="hidden lg:inline-flex items-center h-9 rounded-full bg-white text-black px-4 text-[13px] font-semibold hover:bg-zinc-200 transition" />
            <Link
              href={accountHref}
              aria-label={accountLabel}
              title={accountLabel}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full hover:bg-white/10 transition"
            >
              <UserRound size={26} strokeWidth={1.8} />
            </Link>
          </div>
        </div>

        {/* CATEGORIAS */}
        <nav className="max-w-[1600px] mx-auto h-[44px] md:h-[50px] px-4 md:px-[38px] flex items-center gap-6 md:gap-7 overflow-x-auto whitespace-nowrap text-[13px] md:text-[14px] font-normal [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 transition ${active ? "text-red-500" : "text-zinc-100 hover:text-red-400"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* ESPAÇO HEADER */}
      <div className="h-[108px] md:h-[128px]" />

      {/* MENU LATERAL */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[999] bg-black/70 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full md:w-[400px] h-full bg-[#1b1b1b] text-white flex flex-col shadow-2xl"
            style={{ animation: "drawerIn .25s ease-out" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* topo do menu */}
            <div className="flex items-center justify-between px-6 h-[64px] md:h-[78px] border-b border-zinc-800 shrink-0">
              <span className="text-[22px] font-serif font-black tracking-tight">monatiza</span>
              <button onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="hover:opacity-70 transition">
                <X size={26} />
              </button>
            </div>

            {/* busca */}
            <form
              className="px-5 pt-5 shrink-0"
              onSubmit={(e) => {
                e.preventDefault();
                const q = searchQuery.trim();
                if (q) window.location.href = `/busca?q=${encodeURIComponent(q)}`;
              }}
            >
              <label className="flex items-center gap-3 h-12 rounded-full bg-white/[0.07] px-4 focus-within:bg-white/[0.12] transition">
                <Search size={18} className="text-zinc-400 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar na Monatiza"
                  aria-label="Pesquisar"
                  className="flex-1 bg-transparent text-[15px] text-white placeholder:text-zinc-500 outline-none"
                />
              </label>
            </form>

            {/* categorias (rolável) */}
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              <p className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">
                Categorias
              </p>
              {navItems.map((item) => {
                const Icon = iconFor(item.icon);
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`group flex items-center gap-3 px-3 py-3 rounded-lg transition ${
                      active ? "bg-red-600/15 text-red-500" : "text-zinc-200 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={active ? "text-red-500" : "text-zinc-500 group-hover:text-red-500 transition"}
                    />
                    <span className="flex-1 text-[15px] font-semibold">{item.label}</span>
                    <ChevronRight size={16} className="text-zinc-600 transition group-hover:translate-x-0.5" />
                  </Link>
                );
              })}
            </nav>

            {/* rodapé do menu: acesso do colunista + assinar */}
            <div className="border-t border-zinc-800 p-5 space-y-3 shrink-0">
              <ColumnistEnterButton
                onClick={() => setMenuOpen(false)}
                className="block w-full rounded-full border border-zinc-600 py-3 text-center text-sm font-semibold hover:bg-white/10 transition"
              />
              <Link
                href={accountHref}
                onClick={() => setMenuOpen(false)}
                className="block w-full rounded-full bg-red-600 py-3 text-center text-sm font-semibold hover:bg-red-700 transition"
              >
                {accountLabel}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* BUSCA */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[999] bg-black/80 flex items-start justify-center pt-32 px-5"
          onClick={() => setSearchOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQuery.trim();
              if (q) window.location.href = `/busca?q=${encodeURIComponent(q)}`;
            }}
            className="w-full max-w-[700px]"
          >
            <div className="flex gap-0">
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar..."
                className="flex-1 h-[60px] px-5 bg-[#111] border border-zinc-700 text-white outline-none"
              />
              <button type="submit" className="bg-red-600 px-8 text-white font-bold">
                Buscar
              </button>
            </div>
            <button type="button" onClick={() => setSearchOpen(false)} className="mt-5 text-zinc-400">
              Fechar
            </button>
          </form>
        </div>
      )}
    </>
  );
}
