"use client";

import Link from "next/link";

/**
 * Moldura visual das telas de acesso (Entrar / Criar conta), no mesmo padrão
 * leve e centralizado da página de colunistas. Só apresentação: cada página
 * mantém o próprio formulário e a própria lógica.
 */
export default function AuthShell({
  active,
  title,
  subtitle,
  children,
}: {
  /** aba marcada; sem ela (telas de senha), as abas não aparecem */
  active?: "login" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const tab = (key: "login" | "register", href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`flex-1 h-10 inline-flex items-center justify-center rounded-full text-[14px] font-semibold transition ${
        active === key ? "bg-white text-[#1b1b1d] shadow-[0_2px_10px_-4px_rgba(20,20,25,.25)]" : "text-[#6b6c72] hover:text-[#1b1b1d]"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <main className="relative min-h-screen overflow-hidden bg-white text-[#1b1b1d] [font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',Roboto,Arial,sans-serif] antialiased">
      {/* brilho suave de fundo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] blur-[6px]"
        style={{
          background:
            "radial-gradient(40% 55% at 28% 22%, rgba(224,38,59,.11), transparent 70%), radial-gradient(38% 50% at 74% 18%, rgba(240,164,60,.15), transparent 70%)",
        }}
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col px-5 py-8 sm:py-12">
        <Link href="/" className="mx-auto text-[30px] font-serif font-black tracking-tight text-[#0b0b0c]">
          monatiza
        </Link>

        <div className="my-auto pt-10 pb-6">
          <div className="text-center">
            <h1 className="text-[32px] sm:text-[38px] font-medium leading-tight tracking-[-0.03em]">{title}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5a5b61]">{subtitle}</p>
          </div>

          {active && <nav aria-label="Acesso" className="mt-8 flex gap-1 rounded-full bg-[#f1f0ee] p-1">
            {tab("login", "/login", "Entrar")}
            {/* novos colunistas começam escolhendo um plano na página do programa */}
            {tab("register", "/colunistas#planos", "Criar conta")}
          </nav>}

          <div className="mt-6">{children}</div>
        </div>

        <p className="text-center text-[13px] text-[#8a8b91]">
          <Link href="/" className="hover:text-[#1b1b1d] transition">
            ← Voltar para a Monatiza
          </Link>
          <span className="mx-2">·</span>
          <Link href="/colunistas" className="hover:text-[#1b1b1d] transition">
            Programa de colunistas
          </Link>
        </p>
      </div>
    </main>
  );
}

/** Classes compartilhadas dos campos e botões das telas de acesso. */
export const authInput =
  "w-full h-[52px] rounded-2xl border border-transparent bg-[#f4f4f2] pl-12 pr-4 text-[15px] text-[#1b1b1d] placeholder:text-[#8a8b91] outline-none transition focus:bg-white focus:border-[#e0263b]/40 focus:ring-4 focus:ring-[#e0263b]/[0.08]";
export const authIcon = "absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#8a8b91]";
export const authPrimary =
  "w-full h-[52px] rounded-full bg-[#1b1b1d] text-white text-[15px] font-semibold transition hover:bg-black disabled:opacity-50 shadow-[0_8px_22px_-10px_rgba(20,20,25,.55)]";
export const authSecondary =
  "w-full h-[52px] rounded-full border border-black/10 bg-white text-[15px] font-medium text-[#1b1b1d] flex items-center justify-center gap-3 transition hover:bg-[#f7f7f5] disabled:opacity-50";
