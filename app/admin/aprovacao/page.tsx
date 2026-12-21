"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import PageHeader from "@/components/layout/PageHeader";
import { Check, X, Eye, Loader2, Inbox, Send, Trash2, Megaphone, MessageSquareWarning } from "lucide-react";
import { sanitizeArticleHtml } from "@/lib/sanitizeHtml";

interface Article {
  id: number;
  title: string;
  slug: string;
  category: string;
  author: string;
  journalist_name: string;
  description: string;
  content?: string;
  created_at: string;
}

type Msg = { id: number; user_id: string | null; kind: string; title: string; body: string | null; created_at: string };
type Person = { id: string; name: string | null; display_name: string | null };

async function api(method: "GET" | "POST" | "DELETE", body?: unknown, query = "") {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch(`/api/admin/messages${query}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json };
}

// Motivos frequentes (um toque adiciona ao feedback)
const REASONS = [
  "Faltam fontes ou dados que comprovem as informações.",
  "O título não corresponde ao conteúdo da matéria.",
  "O texto precisa de revisão de português e clareza.",
  "O tema não se encaixa nas editorias da Monatiza.",
  "Há trechos opinativos sem identificação como opinião.",
  "Imagem de capa sem crédito ou sem direito de uso.",
];

export default function AprovacaoPage() {
  const [tab, setTab] = useState<"materias" | "avisos">("materias");
  const [rejecting, setRejecting] = useState<Article | null>(null);
  const [feedback, setFeedback] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState<Article[]>([]);
  const [open, setOpen] = useState<Article | null>(null);
  const [acting, setActing] = useState<number | null>(null);
  const [openBody, setOpenBody] = useState("");
  const [openLoading, setOpenLoading] = useState(false);

  // Carrega o corpo só na hora de visualizar, via função protegida (staff).
  async function openArticle(a: Article) {
    setOpen(a);
    setOpenBody("");
    setOpenLoading(true);
    const { data } = await supabase.rpc("get_article_body", { p_slug: a.slug });
    setOpenBody((data as string) || "");
    setOpenLoading(false);
  }

  async function load() {
    const { data } = await supabase
      .from("articles")
      .select("id, title, slug, category, author, journalist_name, description, created_at")
      .eq("status", "em_analise")
      .order("created_at", { ascending: true });
    setArticles((data as Article[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  async function decide(id: number, status: "publicado" | "rejeitado", text = "") {
    setActing(id);
    const { ok, json } = await api("POST", {
      action: status === "publicado" ? "approve" : "reject",
      article_id: id,
      ...(status === "rejeitado" ? { feedback: text } : {}),
    });
    if (!ok) {
      alert("Erro: " + (json.error || "não foi possível concluir"));
      setActing(null);
      return;
    }
    setNotice(
      json.warning
        ? `Matéria ${status === "publicado" ? "publicada" : "rejeitada"}, mas o aviso não foi enviado: ${json.warning}`
        : status === "publicado"
          ? "Matéria publicada. O colunista foi avisado."
          : "Matéria rejeitada. O feedback foi enviado ao colunista."
    );
    setArticles((prev) => prev.filter((a) => a.id !== id));
    setOpen(null);
    setRejecting(null);
    setFeedback("");
    setActing(null);
  }

  function askReject(a: Article) {
    setRejecting(a);
    setFeedback("");
  }

  return (
    <>
      <style>{`
        .prose-approval h1{font-size:24px;font-weight:700;margin:16px 0 8px;line-height:1.25;}
        .prose-approval h2{font-size:20px;font-weight:700;margin:14px 0 6px;}
        .prose-approval h3{font-size:17px;font-weight:600;margin:12px 0 4px;}
        .prose-approval p{margin:0 0 12px;}
        .prose-approval ul,.prose-approval ol{padding-left:22px;margin:10px 0;}
        .prose-approval li{margin-bottom:5px;}
        .prose-approval a{color:#E0263B;text-decoration:underline;}
        .prose-approval blockquote{border-left:3px solid #E0263B;margin:14px 0;padding:6px 16px;color:#555;font-style:italic;background:#fff8f8;border-radius:0 8px 8px 0;}
        .prose-approval img{max-width:100%;height:auto;border-radius:8px;margin:10px 0;}
        .prose-approval hr{border:none;border-top:1.5px solid #e5e5e5;margin:16px 0;}
      `}</style>
      <PageHeader title="Aprovação" description="Matérias dos colunistas e avisos para eles" />

      <div className="p-6 md:p-8 max-w-3xl">
        <div className="mb-5 inline-flex rounded-xl border border-gray-200 bg-white p-1">
          {([
            ["materias", "Matérias em análise"],
            ["avisos", "Avisos para colunistas"],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-lg px-4 py-2 text-[13px] font-semibold transition ${
                tab === k ? "bg-[#0b0b0c] text-white" : "text-gray-500 hover:text-black"
              }`}
            >
              {label}
              {k === "materias" && articles.length > 0 && (
                <span className="ml-1.5 rounded-full bg-[#E0263B] px-1.5 text-[11px] text-white">{articles.length}</span>
              )}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-[13px] text-gray-700">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} className="text-gray-400 hover:text-black" aria-label="Fechar">
              <X size={15} />
            </button>
          </div>
        )}

        {tab === "avisos" ? (
          <AvisosAdmin />
        ) : loading ? (
          <p className="text-sm text-zinc-400">Carregando…</p>
        ) : articles.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center">
            <Inbox size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-semibold">Nenhuma publicação em análise.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {articles.map((a) => (
              <div key={a.id} className="bg-white border border-gray-100 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#E0263B]">{a.category}</span>
                    <h3 className="text-[15px] font-bold text-black leading-snug mt-1">{a.title}</h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {a.journalist_name || a.author} · {new Date(a.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <button
                    onClick={() => openArticle(a)}
                    className="flex items-center gap-1.5 border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg text-[13px] font-semibold hover:border-gray-400 transition"
                  >
                    <Eye size={14} /> Ver conteúdo
                  </button>
                  <Link
                    href={`/admin/articles/${a.id}`}
                    className="border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg text-[13px] font-semibold hover:border-gray-400 transition"
                  >
                    Editar
                  </Link>
                  <div className="flex-1" />
                  <button
                    onClick={() => askReject(a)}
                    disabled={acting === a.id}
                    className="flex items-center gap-1.5 border border-red-200 text-red-600 px-3 py-1.5 rounded-lg text-[13px] font-semibold hover:bg-red-50 transition disabled:opacity-50"
                  >
                    <X size={14} /> Rejeitar
                  </button>
                  <button
                    onClick={() => decide(a.id, "publicado")}
                    disabled={acting === a.id}
                    className="flex items-center gap-1.5 bg-[#0b0b0c] text-white px-4 py-1.5 rounded-lg text-[13px] font-semibold hover:bg-[#E0263B] transition disabled:opacity-50"
                  >
                    {acting === a.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    Aprovar e publicar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de visualização */}
      {open && (
        <div className="fixed inset-0 z-[999] bg-black/60 flex items-start justify-center overflow-y-auto p-4 md:p-10">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 md:p-8">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#E0263B]">{open.category}</span>
                <h2 className="text-2xl font-black text-black leading-tight mt-1">{open.title}</h2>
                <p className="text-xs text-gray-400 mt-1">{open.journalist_name || open.author}</p>
              </div>
              <button onClick={() => setOpen(null)} className="text-gray-400 hover:text-black">
                <X size={22} />
              </button>
            </div>
            {open.description && <p className="text-gray-600 italic border-l-2 border-[#E0263B] pl-3 mb-4">{open.description}</p>}
            {openLoading ? (
              <div className="text-[15px] text-gray-400">Carregando…</div>
            ) : (
              <div
                className="prose-approval text-[15px] leading-relaxed text-gray-800 max-h-[50vh] overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(openBody) }}
              />
            )}
            <div className="flex items-center gap-2 mt-6 pt-4 border-t border-gray-100">
              <button
                onClick={() => askReject(open)}
                disabled={acting === open.id}
                className="flex items-center gap-1.5 border border-red-200 text-red-600 px-4 py-2 rounded-lg text-[13px] font-semibold hover:bg-red-50 transition disabled:opacity-50"
              >
                <X size={14} /> Rejeitar
              </button>
              <div className="flex-1" />
              <button
                onClick={() => decide(open.id, "publicado")}
                disabled={acting === open.id}
                className="flex items-center gap-1.5 bg-[#0b0b0c] text-white px-5 py-2 rounded-lg text-[13px] font-semibold hover:bg-[#E0263B] transition disabled:opacity-50"
              >
                {acting === open.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                Aprovar e publicar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Rejeitar com feedback */}
      {rejecting && (
        <div className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto bg-black/60 p-4 md:p-10">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6">
            <div className="mb-1 flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-red-600">
                  <MessageSquareWarning size={14} /> Rejeitar matéria
                </p>
                <h3 className="mt-1 text-[17px] font-bold leading-snug text-black">{rejecting.title}</h3>
                <p className="text-xs text-gray-400">{rejecting.journalist_name || rejecting.author}</p>
              </div>
              <button onClick={() => setRejecting(null)} className="text-gray-400 hover:text-black" aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <label className="mt-4 block text-[12px] font-semibold text-gray-500" htmlFor="feedback">
              Feedback para o colunista (aparece no painel dele, em Avisos)
            </label>
            <textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={5}
              placeholder="Explique o que precisa mudar para a matéria ser aprovada…"
              className="mt-1.5 w-full resize-none rounded-xl border border-gray-200 px-3.5 py-3 text-[14px] outline-none focus:border-black"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFeedback((f) => (f.trim() ? `${f.trim()}\n• ${r}` : `• ${r}`))}
                  className="rounded-full bg-gray-100 px-3 py-1 text-[12px] text-gray-600 hover:bg-gray-200"
                >
                  + {r}
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button onClick={() => setRejecting(null)} className="rounded-lg border border-gray-200 px-4 py-2 text-[13px] font-semibold text-gray-600">
                Cancelar
              </button>
              <button
                onClick={() => decide(rejecting.id, "rejeitado", feedback)}
                disabled={acting === rejecting.id}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {acting === rejecting.id ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
                Rejeitar e enviar feedback
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


/** Aba "Avisos para colunistas": envia comunicados e lista o que já foi enviado. */
function AvisosAdmin() {
  const [loading, setLoading] = useState(true);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [to, setTo] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  async function reload() {
    const { ok, json } = await api("GET");
    if (ok) {
      setMsgs(json.messages || []);
      setPeople(json.columnists || []);
      setSetupNeeded(!!json.setupNeeded);
    } else setErr(json.error || "Não foi possível carregar os avisos.");
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, []);

  const nameOf = (id: string | null) => {
    if (!id) return "Todos os colunistas";
    const p = people.find((x) => x.id === id);
    return p?.display_name || p?.name || "Colunista";
  };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!title.trim()) return setErr("Escreva um título.");
    setSending(true);
    const { ok, json } = await api("POST", { action: "send", user_id: to || null, title, body });
    setSending(false);
    if (!ok) return setErr(json.error || "Não foi possível enviar.");
    setTitle("");
    setBody("");
    reload();
  }

  async function remove(id: number) {
    if (!confirm("Apagar este aviso? Ele some do painel dos colunistas.")) return;
    const { ok, json } = await api("DELETE", undefined, `?id=${id}`);
    if (!ok) return alert(json.error || "Não foi possível apagar.");
    setMsgs((m) => m.filter((x) => x.id !== id));
  }

  const kindLabel: Record<string, string> = { rejeicao: "Rejeição", aprovacao: "Publicação", comunicado: "Comunicado" };

  return (
    <div className="space-y-5">
      {setupNeeded && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">
          <b>Falta um passo no Supabase:</b> rode o script <code>supabase/migrations/0032_colunistas_avisos_cursos.sql</code> no SQL
          Editor para ativar os avisos.
        </div>
      )}

      <form onSubmit={send} className="rounded-2xl border border-gray-100 bg-white p-5">
        <p className="mb-3 flex items-center gap-2 text-[14px] font-bold text-black">
          <Megaphone size={16} className="text-[#E0263B]" /> Novo comunicado
        </p>
        <label className="block text-[12px] font-semibold text-gray-500" htmlFor="para">Para</label>
        <select
          id="para"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[14px] outline-none focus:border-black"
        >
          <option value="">Todos os colunistas</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.display_name || p.name || p.id}
            </option>
          ))}
        </select>
        <label className="mt-3 block text-[12px] font-semibold text-gray-500" htmlFor="titulo-aviso">Título</label>
        <input
          id="titulo-aviso"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          placeholder="Ex.: Novo curso disponível na aba Cursos"
          className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-[14px] outline-none focus:border-black"
        />
        <label className="mt-3 block text-[12px] font-semibold text-gray-500" htmlFor="texto-aviso">Mensagem</label>
        <textarea
          id="texto-aviso"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          placeholder="Escreva o comunicado…"
          className="mt-1 w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-[14px] outline-none focus:border-black"
        />
        {err && <p className="mt-2 text-[13px] text-red-600">{err}</p>}
        <div className="mt-3 flex justify-end">
          <button
            disabled={sending}
            className="flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-50"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Enviar aviso
          </button>
        </div>
      </form>

      <div>
        <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wider text-gray-400">Enviados</p>
        {loading ? (
          <p className="text-sm text-zinc-400">Carregando…</p>
        ) : msgs.length === 0 ? (
          <p className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-[13px] text-gray-500">Nenhum aviso enviado ainda.</p>
        ) : (
          <ul className="space-y-2">
            {msgs.map((m) => (
              <li key={m.id} className="rounded-2xl border border-gray-100 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] text-gray-400">
                      {kindLabel[m.kind] || m.kind} · {nameOf(m.user_id)} · {new Date(m.created_at).toLocaleString("pt-BR")}
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold text-black">{m.title}</p>
                    {m.body && <p className="mt-1 whitespace-pre-line text-[13px] text-gray-600">{m.body}</p>}
                  </div>
                  <button onClick={() => remove(m.id)} className="shrink-0 text-gray-300 hover:text-red-600" aria-label="Apagar aviso">
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
