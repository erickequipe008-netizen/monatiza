"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { FileText, Clock3, CreditCard, CheckCircle2, Plus, PenLine, Mail, Phone, GraduationCap, ArrowRight } from "lucide-react";
import NoticesBox from "@/components/journalist/NoticesBox";
import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, supportWhatsAppUrl } from "@/lib/support";
import { COLUMNIST_PLANS, formatBRL } from "@/lib/columnist";

interface Profile {
  name: string;
  email: string;
  avatarUrl: string;
  createdAt: string;
}

interface ColumnistPlanRow {
  plan: number;
  monthly_credits: number;
  status: string;
}

export default function DashboardHome() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState({ publicados: 0, pendentes: 0, disponiveis: 0, usados: 0 });
  const [colPlan, setColPlan] = useState<ColumnistPlanRow | null>(null);
  const [justJoined, setJustJoined] = useState(false);
  // valor efetivamente cobrado na última mensalidade (assinantes antigos mantêm o preço original)
  const [paidAmount, setPaidAmount] = useState<number | null>(null);

  useEffect(() => {
    setJustJoined(new URLSearchParams(window.location.search).get("colunista") === "1");
  }, []);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const meta = (user.user_metadata ?? {}) as { display_name?: string; name?: string };
      const { data: j } = await supabase
        .from("journalists")
        .select("name, display_name, avatar_url, email, created_at")
        .eq("id", user.id)
        .maybeSingle();

      setProfile({
        name: j?.display_name || j?.name || meta.display_name || meta.name || "Jornalista",
        email: user.email || j?.email || "",
        avatarUrl: j?.avatar_url || "",
        createdAt: j?.created_at || user.created_at || "",
      });

      const { data: arts } = await supabase.from("articles").select("status").eq("author_id", user.id);
      const list = arts || [];
      const publicados = list.filter((a) => a.status === "publicado").length;
      const pendentes = list.filter((a) => a.status === "em_analise" || a.status === "aprovado").length;

      const { data: c } = await supabase
        .from("journalist_credits")
        .select("balance, total_used")
        .eq("journalist_id", user.id)
        .maybeSingle();

      const { data: cp } = await supabase
        .from("columnist_plans")
        .select("plan, monthly_credits, status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cp) {
        setColPlan(cp as ColumnistPlanRow);
        // mensalidades do plano ficam em credit_transactions com o id do checkout (cs_) ou da fatura (in_)
        const { data: lastPay } = await supabase
          .from("credit_transactions")
          .select("amount_paid")
          .eq("journalist_id", user.id)
          .eq("credits_added", cp.monthly_credits)
          .or("stripe_payment_id.like.cs_%,stripe_payment_id.like.in_%")
          .gt("amount_paid", 0)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (lastPay?.amount_paid) setPaidAmount(Math.round(Number(lastPay.amount_paid) * 100));
      }

      setStats({ publicados, pendentes, disponiveis: c?.balance ?? 0, usados: c?.total_used ?? 0 });
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return <div className="p-10 text-sm text-[#8a8b91]">Carregando…</div>;
  }

  const cards = [
    {
      label: "Publicados",
      value: stats.publicados,
      icon: FileText,
      hint: "Artigos seus que já estão no ar no site.",
    },
    {
      label: "Em análise",
      value: stats.pendentes,
      icon: Clock3,
      hint: "Enviados e em revisão pela Redação.",
    },
    {
      label: "Créditos disponíveis",
      value: stats.disponiveis,
      icon: CreditCard,
      hint: "Cada envio de artigo usa 1 crédito.",
      accent: true,
    },
    {
      label: "Créditos utilizados",
      value: stats.usados,
      icon: CheckCircle2,
      hint: "Total de créditos já usados em envios.",
    },
  ];

  const planCfg = colPlan ? COLUMNIST_PLANS[colPlan.plan] : null;
  const status = colPlan?.status;
  const statusLabel =
    status === "active"
      ? "Ativo"
      : status === "pending"
        ? "Aguardando pagamento"
        : status === "past_due"
          ? "Pagamento pendente"
          : "Cancelado";
  const statusCls =
    status === "active"
      ? "bg-zinc-100 text-zinc-900"
      : status === "pending"
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-red-600";
  const firstName = (profile?.name || "").split(" ")[0];

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12">
      {justJoined && (
        <div className="mb-8 rounded-3xl bg-zinc-100 px-6 py-5 flex items-start gap-3">
          <CheckCircle2 size={20} className="text-zinc-900 shrink-0 mt-0.5" />
          <div className="text-sm text-zinc-900">
            <p className="font-semibold">Bem-vindo(a) ao programa de colunistas da Monatiza!</p>
            <p className="mt-0.5 text-zinc-700">
              Assim que o pagamento for confirmado, seus créditos do mês são liberados automaticamente aqui —
              isso leva alguns instantes. Recarregue a página se ainda não apareceram.
            </p>
          </div>
        </div>
      )}

      {/* Saudação */}
      <section className="flex flex-col sm:flex-row sm:items-center gap-5 mb-10">
        {profile?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatarUrl} alt={profile.name} className="w-16 h-16 rounded-full object-cover" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#1b1b1d] text-white flex items-center justify-center text-xl font-semibold">
            {(profile?.name || "M").charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] md:text-[34px] font-medium tracking-[-0.03em] leading-tight text-[#1b1b1d] truncate">
            Olá, {firstName || profile?.name}
          </h1>
          <p className="text-[14px] text-[#6b6c72] truncate">
            {profile?.email}
            {profile?.createdAt && (
              <>
                {" · "}Na Monatiza desde{" "}
                {new Date(profile.createdAt).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
              </>
            )}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 lg:gap-8 items-start">
        {/* COLUNA PRINCIPAL */}
        <div className="space-y-6 min-w-0">
          {/* Plano de colunista */}
          {planCfg && (
            <section className="bg-white rounded-3xl p-6 md:p-7 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-full bg-[#fdecea] text-[#E0263B] flex items-center justify-center shrink-0">
                  <PenLine size={19} />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] text-[#8a8b91]">Seu plano de colunista</p>
                  <p className="text-[17px] font-semibold text-[#1b1b1d]">
                    {planCfg.name} · {formatBRL(paidAmount ?? planCfg.amount)}/mês
                  </p>
                  <p className="text-[13px] text-[#6b6c72]">
                    {colPlan!.monthly_credits} {colPlan!.monthly_credits === 1 ? "crédito" : "créditos"} de publicação por mês, renovados a cada mensalidade
                  </p>
                </div>
              </div>
              <span className={`text-[12px] font-semibold px-3 py-1.5 rounded-full ${statusCls}`}>{statusLabel}</span>
            </section>
          )}

          {/* Números */}
          <NoticesBox />

          <section>
            <h2 className="text-[13px] font-medium text-[#8a8b91] mb-3 px-1">Seus números</h2>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
              {cards.map((c) => {
                const Icon = c.icon;
                return (
                  <div key={c.label} className="bg-white rounded-3xl p-5 flex flex-col">
                    <div className="flex items-start gap-2 text-[#6b6c72] min-h-[40px]">
                      <Icon size={15} className={`mt-[3px] shrink-0 ${c.accent ? "text-[#E0263B]" : ""}`} />
                      <p className="text-[13px] font-medium leading-snug">{c.label}</p>
                    </div>
                    <p
                      className={`mt-2 text-[40px] font-medium tracking-[-0.03em] leading-none ${
                        c.accent ? "text-[#E0263B]" : "text-[#1b1b1d]"
                      }`}
                    >
                      {c.value}
                    </p>
                    <p className="mt-3 text-[12px] leading-snug text-[#8a8b91]">{c.hint}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Ações */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
            {stats.disponiveis > 0 ? (
              <Link
                href="/dashboard/novo"
                className="group bg-[#1b1b1d] rounded-3xl px-6 py-6 flex items-center justify-between hover:bg-black transition-colors"
              >
                <div>
                  <p className="text-[12px] text-white/50 mb-1">Publicar</p>
                  <p className="text-white text-[17px] font-semibold">Nova publicação</p>
                </div>
                <span className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-[#E0263B] flex items-center justify-center transition">
                  <Plus size={20} className="text-white" />
                </span>
              </Link>
            ) : colPlan?.status === "active" ? (
              <Link
                href="/dashboard/creditos"
                className="group bg-[#E0263B] rounded-3xl px-6 py-6 flex items-center justify-between hover:opacity-90 transition"
              >
                <div>
                  <p className="text-[12px] text-white/70 mb-1">Sem créditos este mês</p>
                  <p className="text-white text-[17px] font-semibold">Adquirir créditos adicionais</p>
                </div>
                <CreditCard size={20} className="text-white" />
              </Link>
            ) : (
              <Link
                href="/colunistas#planos"
                className="group bg-[#E0263B] rounded-3xl px-6 py-6 flex items-center justify-between hover:opacity-90 transition"
              >
                <div>
                  <p className="text-[12px] text-white/70 mb-1">Sem plano ativo</p>
                  <p className="text-white text-[17px] font-semibold">Escolher um plano de colunista</p>
                </div>
                <PenLine size={20} className="text-white" />
              </Link>
            )}

            <Link
              href="/dashboard/publicacoes"
              className="group bg-white rounded-3xl px-6 py-6 flex items-center justify-between hover:shadow-[0_12px_30px_-18px_rgba(20,20,25,.35)] transition"
            >
              <div>
                <p className="text-[12px] text-[#8a8b91] mb-1">Arquivo</p>
                <p className="text-[#1b1b1d] text-[17px] font-semibold">Minhas publicações</p>
              </div>
              <span className="w-10 h-10 rounded-full bg-[#f4f4f2] flex items-center justify-center">
                <FileText size={18} className="text-[#6b6c72]" />
              </span>
            </Link>
          </section>
        </div>

        {/* COLUNA LATERAL — diretrizes e suporte */}
        <aside className="space-y-6">
          <Link
            href="/dashboard/cursos"
            className="group flex items-center gap-4 rounded-3xl bg-[#1b1b1d] p-5 text-white transition hover:bg-black"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white group-hover:bg-[#E0263B]">
              <GraduationCap size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-white/55">Cursos da Redação</span>
              <span className="block text-[15px] font-semibold">Materiais para estudar</span>
            </span>
            <ArrowRight size={17} className="text-white/60" />
          </Link>

          <section className="bg-white rounded-3xl p-6">
            <p className="text-[12px] font-semibold text-[#E0263B]">Diretrizes</p>
            <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.01em] text-[#1b1b1d]">Como criar seu artigo</h2>
            <ol className="mt-5 space-y-4">
              {GUIDE.map((g, i) => (
                <li key={g.title} className="flex gap-3">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-[#f4f4f2] text-[12px] font-semibold text-[#1b1b1d] flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-[#1b1b1d]">{g.title}</p>
                    <p className="text-[13px] leading-relaxed text-[#6b6c72]">{g.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 pt-5 border-t border-black/[0.06]">
              <p className="text-[13px] font-semibold text-[#1b1b1d] mb-2">Regras editoriais</p>
              <ul className="space-y-1.5 text-[13px] leading-relaxed text-[#6b6c72]">
                {RULES.map((r) => (
                  <li key={r} className="flex gap-2">
                    <span className="text-[#E0263B]">·</span>
                    {r}
                  </li>
                ))}
              </ul>
              <Link href="/colunistas#termos" className="inline-block mt-3 text-[13px] font-semibold text-[#E0263B] hover:underline">
                Ver termos completos
              </Link>
            </div>
          </section>

          <section className="bg-white rounded-3xl p-6">
            <p className="text-[12px] font-semibold text-[#8a8b91]">Suporte ao colunista</p>
            <h2 className="mt-1 text-[17px] font-semibold text-[#1b1b1d]">Ficou com alguma dúvida?</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#6b6c72]">
              Fale com a Redação pelo e-mail ou WhatsApp.
            </p>
            <div className="mt-4 space-y-2">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="flex items-center gap-3 rounded-2xl bg-[#f4f4f2] px-4 py-3 text-[14px] font-medium text-[#1b1b1d] hover:bg-[#ecebe8] transition"
              >
                <Mail size={16} className="text-[#6b6c72]" /> {SUPPORT_EMAIL}
              </a>
              <a
                href={supportWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-2xl bg-[#f4f4f2] px-4 py-3 text-[14px] font-medium text-[#1b1b1d] hover:bg-[#ecebe8] transition"
              >
                <Phone size={16} className="text-[#6b6c72]" /> {SUPPORT_PHONE_DISPLAY}
              </a>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

// Passo a passo da criação de artigo (reflete o formulário de "Nova publicação" e o fluxo de revisão).
const GUIDE = [
  { title: "Título e resumo", text: "Um título claro e um resumo de até 160 caracteres, exibido na listagem." },
  { title: "Categoria e capa", text: "Escolha a editoria e envie uma imagem de capa com o crédito do autor ou da fonte." },
  { title: "Texto", text: "Escreva o artigo no editor. Cite fontes, dados e veículos sempre que usar informações de terceiros." },
  { title: "Envio para análise", text: "Cada envio usa 1 crédito. A Redação revisa e aprova ou pede ajustes antes da publicação." },
  { title: "Publicação", text: "Aprovado, o artigo vai ao ar assinado por você e pode ser divulgado nas redes da Monatiza." },
];

// Resumo dos termos do colaborador (texto completo em /colunistas#termos).
const RULES = [
  "Conteúdo de sua autoria ou com a fonte original citada.",
  "Fotos e ilustrações sempre com o nome do autor ou da fonte.",
  "Sem conteúdo pornográfico, racista, apologista ou que exponha terceiros.",
  "A Redação pode editar ou recusar qualquer material enviado.",
];
