"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { ExternalLink, CheckCircle2, CreditCard, PenLine, MessageSquareWarning } from "lucide-react";
import { useColumnistMessages } from "@/lib/columnistMessages";
import { trackColumnistPayment } from "@/lib/adsConversion";
import { COLUMNIST_PLANS } from "@/lib/columnist";

interface Article {
  id: number;
  title: string;
  slug: string;
  category: string;
  status: string;
  created_at: string;
}

interface Credits {
  balance: number;
  total_used: number;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  publicado: { label: "Publicado", cls: "bg-zinc-100 text-zinc-900" },
  aprovado: { label: "Aprovado", cls: "bg-blue-100 text-blue-700" },
  em_analise: { label: "Em análise", cls: "bg-amber-100 text-amber-700" },
  rejeitado: { label: "Rejeitado", cls: "bg-red-100 text-red-700" },
};

export default function MinhasPublicacoes() {
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState<Article[]>([]);
  const [credits, setCredits] = useState<Credits>({ balance: 0, total_used: 0 });
  const [planName, setPlanName] = useState<string | null>(null);
  const [justJoined, setJustJoined] = useState(false);
  const { messages } = useColumnistMessages(100);
  // feedback da Redação para cada matéria rejeitada
  const feedbackFor = (id: number) => messages.find((m) => m.kind === "rejeicao" && m.article_id === id);

  useEffect(() => {
    setJustJoined(new URLSearchParams(window.location.search).get("colunista") === "1");
    void trackColumnistPayment();
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("articles")
        .select("id, title, slug, category, status, created_at")
        .eq("author_id", user.id)
        .order("created_at", { ascending: false });
      setArticles((data as Article[]) || []);

      const { data: c } = await supabase
        .from("journalist_credits")
        .select("balance, total_used")
        .eq("journalist_id", user.id)
        .maybeSingle();
      if (c) setCredits(c as Credits);

      const { data: cp } = await supabase
        .from("columnist_plans")
        .select("plan, status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cp?.status === "active") setPlanName(COLUMNIST_PLANS[cp.plan]?.name ?? null);

      setLoading(false);
    })();
  }, []);

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 md:py-10">
      {justJoined && (
        <div className="rounded-2xl border border-zinc-200 bg-zinc-100 px-5 py-4 flex items-start gap-3 mb-6">
          <CheckCircle2 size={20} className="text-zinc-900 shrink-0 mt-0.5" />
          <div className="text-sm text-zinc-700">
            <p className="font-bold">Bem-vindo(a) ao programa de colunistas da Monatiza!</p>
            <p className="mt-0.5">
              Seu acesso é liberado assim que o pagamento for confirmado — isso leva alguns instantes.
              Se as publicações disponíveis ainda estiverem zeradas, recarregue a página.
            </p>
          </div>
        </div>
      )}

      <h1 className="text-2xl font-semibold text-[#1b1b1d] mb-1">Minhas publicações</h1>
      <p className="text-sm text-zinc-500 mb-5">Acompanhe o status de cada matéria enviada.</p>

      {/* Resumo de publicações do mês */}
      <div className="bg-white rounded-3xl px-5 py-4 mb-6 flex flex-wrap items-center gap-x-8 gap-y-3">
        <div>
          <p className="text-[11px]  text-zinc-400">Publicações disponíveis</p>
          <p className="text-2xl font-semibold" style={{ color: credits.balance > 0 ? "#1b1b1d" : "#E0263B" }}>
            {loading ? "…" : credits.balance}
          </p>
        </div>
        <div>
          <p className="text-[11px]  text-zinc-400">Utilizadas</p>
          <p className="text-2xl font-semibold text-zinc-500">{loading ? "…" : credits.total_used}</p>
        </div>
        {planName && (
          <div>
            <p className="text-[11px]  text-zinc-400">Plano</p>
            <p className="text-sm font-bold text-[#1b1b1d] mt-1.5">{planName}</p>
          </div>
        )}
        <div className="ml-auto">
          {!loading && credits.balance > 0 ? (
            <Link
              href="/dashboard/novo"
              className="inline-flex items-center gap-2 bg-[#1b1b1d] text-white px-4 py-2.5 rounded-full text-sm font-bold hover:bg-[#E0263B] transition"
            >
              <PenLine size={15} /> Nova publicação
            </Link>
          ) : !loading ? (
            <Link
              href="/dashboard/creditos"
              className="inline-flex items-center gap-2 bg-[#E0263B] text-white px-4 py-2.5 rounded-full text-sm font-bold hover:opacity-90 transition"
            >
              <CreditCard size={15} /> Suas publicações do mês acabaram — adquirir mais
            </Link>
          ) : null}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-400">Carregando…</p>
      ) : articles.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center">
          <p className="text-zinc-500 font-semibold">Você ainda não enviou nenhuma publicação.</p>
          <Link href="/dashboard/novo" className="inline-block mt-4 bg-[#1b1b1d] text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#E0263B] transition">
            Nova publicação
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-zinc-400 border-b border-[#E8E6E1]">
                <th className="px-5 py-3 font-semibold">Título</th>
                <th className="px-5 py-3 font-semibold hidden sm:table-cell">Categoria</th>
                <th className="px-5 py-3 font-semibold hidden sm:table-cell">Data</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => {
                const s = STATUS[a.status] || STATUS.em_analise;
                return (
                  <tr key={a.id} className="border-b border-[#F0EFEC] last:border-0">
                    <td className="px-5 py-4 font-semibold text-[#1b1b1d] max-w-[280px] truncate">{a.title}</td>
                    <td className="px-5 py-4 text-sm text-zinc-500 hidden sm:table-cell">{a.category}</td>
                    <td className="px-5 py-4 text-sm text-zinc-400 hidden sm:table-cell">
                      {new Date(a.created_at).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.cls}`}>{s.label}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {a.status === "publicado" && (
                        <Link
                          href={`/noticia/${a.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-[#E0263B] transition"
                        >
                          <ExternalLink size={14} /> Ver
                        </Link>
                      )}
                      {a.status === "rejeitado" && feedbackFor(a.id) && (
                        <Link
                          href={`/dashboard/avisos#aviso-${feedbackFor(a.id)!.id}`}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-red-600 hover:underline"
                        >
                          <MessageSquareWarning size={14} /> Ver motivo
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
