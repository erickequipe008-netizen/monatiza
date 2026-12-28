"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/timeAgo";
import { COMMENT_MAX, type ArticleComment, type CommentsPage } from "@/lib/comments";
import { ensureProfile } from "@/lib/premium/community";
import VerifiedBadge from "@/components/premium/VerifiedBadge";

async function call<T>(method: string, query: string, body?: object): Promise<T & { error?: string }> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  try {
    const res = await fetch(`/api/comentarios${query}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body && JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { error: "Sem conexão. Tente de novo." } as T & { error?: string };
  }
}

/** Cores do portal (fundo claro) e do app (acompanha o tema claro ou escuro). */
const SITE = {
  title: "text-zinc-950",
  strong: "text-zinc-900",
  body: "text-zinc-800",
  soft: "text-zinc-500",
  main: "bg-[#1b1b1b] text-white hover:bg-black",
  quiet: "text-zinc-500 hover:text-zinc-900",
  field: "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900",
  photo: "bg-zinc-200 text-zinc-600",
  more: "border-zinc-300 text-zinc-900 hover:border-zinc-900",
  red: "!text-[#b91c1c]",
};
const APP: typeof SITE = {
  title: "text-zinc-100",
  strong: "text-zinc-100",
  body: "text-zinc-200",
  soft: "text-zinc-400",
  main: "bg-[var(--mz-accent)] text-[var(--mz-on-accent)] hover:opacity-90",
  quiet: "text-zinc-400 hover:text-zinc-200",
  field: "border-white/15 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-400 focus:border-[var(--mz-accent)]",
  photo: "pro-avatar",
  more: "border-white/15 text-zinc-100 hover:border-white/30",
  red: "!text-[#f0566a]",
};
const Skin = createContext(SITE);
const mainCls = "inline-flex h-11 items-center justify-center rounded-full px-6 text-[14px] font-semibold transition disabled:opacity-50";
const quietCls = "py-1.5 text-[13px] font-medium transition disabled:opacity-50";

function Photo({ c, size }: { c: ArticleComment; size: number }) {
  const k = useContext(Skin);
  return c.author.avatar ? (
    <span className="block shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.author.avatar} alt="" loading="lazy" referrerPolicy="no-referrer" className="block !h-full !w-full !max-w-none object-cover" />
    </span>
  ) : (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${k.photo}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {c.author.name.charAt(0).toUpperCase()}
    </span>
  );
}

function Form({ label, onSend, onCancel, autoFocus }: { label: string; onSend: (t: string) => Promise<string | null>; onCancel?: () => void; autoFocus?: boolean }) {
  const k = useContext(Skin);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        const error = await onSend(text);
        setBusy(false);
        setErr(error || "");
        if (!error) setText("");
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={COMMENT_MAX}
        rows={3}
        autoFocus={autoFocus}
        aria-label={label}
        placeholder={label}
        className={`block w-full resize-y rounded-xl border px-4 py-3 text-[16px] leading-relaxed outline-none ${k.field}`}
      />
      {err && <p role="alert" className={`mt-2 text-[14px] ${k.red}`}>{err}</p>}
      <div className="mt-3 flex items-center justify-end gap-5">
        {text.length > COMMENT_MAX - 200 && <span className={`mr-auto text-[13px] ${k.soft}`}>{COMMENT_MAX - text.length} caracteres restantes</span>}
        {onCancel && <button type="button" onClick={onCancel} className={`${quietCls} ${k.quiet}`}>Cancelar</button>}
        <button disabled={busy || !text.trim()} className={`${mainCls} ${k.main}`}>{busy ? "Publicando" : "Publicar"}</button>
      </div>
    </form>
  );
}

/**
 * Comentários no fim da matéria, no portal e no app: a lista é a mesma nos dois.
 * Todos leem; comenta quem tem perfil no app.
 */
export default function ArticleComments({ articleId, app = false }: { articleId: number; app?: boolean }) {
  const k = app ? APP : SITE;
  const main = `${mainCls} ${k.main}`;
  const quiet = `${quietCls} ${k.quiet}`;
  const pathname = usePathname();
  const back = encodeURIComponent(`${pathname}#comentarios`);
  const box = useRef<HTMLElement>(null);
  const [page, setPage] = useState<CommentsPage | null>(null);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [more, setMore] = useState(false);

  const load = useCallback(async () => {
    // no app a pessoa já está logada: garante o perfil antes de abrir
    if (app) await ensureProfile().catch(() => null);
    const p = await call<CommentsPage>("GET", `?artigo=${articleId}`);
    if (!p.error) setPage(p);
  }, [articleId, app]);

  // só busca quando o leitor se aproxima do fim da matéria
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (e) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        load();
      },
      { rootMargin: "800px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [load]);

  if (page && !page.open) return null;

  const patch = (id: number, p: Partial<ArticleComment>) => setPage((v) => v && { ...v, comments: v.comments.map((c) => (c.id === id ? { ...c, ...p } : c)) });

  async function send(content: string, parent_id?: number) {
    const r = await call<{ comment?: ArticleComment }>("POST", "", { article_id: articleId, parent_id, content });
    if (!r.comment) return r.error || "Não foi possível publicar.";
    const c = r.comment;
    setPage((v) => v && { ...v, total: v.total + 1, comments: c.parent_id ? [...v.comments, c] : [c, ...v.comments] });
    setReplyTo(null);
    return null;
  }
  async function like(c: ArticleComment) {
    const on = !c.liked;
    patch(c.id, { liked: on, likes: c.likes + (on ? 1 : -1) });
    const r = await call("POST", "", { action: "curtir", id: c.id, on });
    if (r.error) patch(c.id, { liked: c.liked, likes: c.likes });
  }
  async function report(c: ArticleComment) {
    const r = await call("POST", "", { action: "denunciar", id: c.id });
    setAsking(null);
    setNote({ id: c.id, text: r.error || "Denúncia enviada para a Redação." });
  }
  async function remove(c: ArticleComment) {
    const r = await call("DELETE", `?id=${c.id}`);
    setAsking(null);
    if (r.error) return setNote({ id: c.id, text: r.error });
    load();
  }
  async function loadMore() {
    if (!page?.next) return;
    setMore(true);
    const p = await call<CommentsPage>("GET", `?artigo=${articleId}&antes=${page.next}`);
    setMore(false);
    if (!p.error) setPage((v) => v && { ...v, next: p.next, comments: [...v.comments, ...p.comments.filter((c) => !v.comments.some((x) => x.id === c.id))] });
  }

  const can = page?.me === "ok";
  const item = (c: ArticleComment) => {
    const canDelete = c.mine || page?.admin;
    return (
      <div className="flex gap-3">
        <Photo c={c} size={c.parent_id ? 32 : 40} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 text-[14px] leading-snug">
            <span className={`font-semibold ${k.strong}`}>{c.author.name}</span>
            {c.author.verified && <VerifiedBadge tier={c.author.tier} />}
            <time dateTime={c.created_at} className={`text-[13px] ${k.soft}`}>{timeAgo(c.created_at)}</time>
          </p>
          <p className={`mt-1 whitespace-pre-line break-words text-[16px] leading-relaxed ${k.body}`}>{c.content}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5">
            {asking === c.id ? (
              <>
                <span className={`text-[13px] ${k.body}`}>{canDelete ? "Excluir este comentário?" : "Denunciar este comentário?"}</span>
                <button onClick={() => (canDelete ? remove(c) : report(c))} className={`${quiet} ${k.red}`}>{canDelete ? "Excluir" : "Denunciar"}</button>
                <button onClick={() => setAsking(null)} className={quiet}>Cancelar</button>
              </>
            ) : (
              <>
                {can ? (
                  <button onClick={() => like(c)} aria-pressed={c.liked} className={`${quiet} ${c.liked ? k.red : ""}`}>{c.liked ? "Curtido" : "Curtir"}{c.likes > 0 && ` (${c.likes})`}</button>
                ) : (
                  c.likes > 0 && <span className={`py-1.5 text-[13px] ${k.soft}`}>{c.likes} {c.likes === 1 ? "curtida" : "curtidas"}</span>
                )}
                {can && <button onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className={quiet}>Responder</button>}
                {(canDelete || can) && <button onClick={() => setAsking(c.id)} className={quiet}>{canDelete ? "Excluir" : "Denunciar"}</button>}
              </>
            )}
          </div>
          {note?.id === c.id && <p role="status" className={`mt-1 text-[13px] ${k.body}`}>{note.text}</p>}
          {replyTo === c.id && (
            <div className="mt-3">
              <Form label={`Responder a ${c.author.name}`} autoFocus onCancel={() => setReplyTo(null)} onSend={(t) => send(t, c.id)} />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <Skin.Provider value={k}>
    <section ref={box} id="comentarios" aria-labelledby="comentarios-titulo" className="mt-12 min-h-[180px] scroll-mt-[150px] font-sans">
      <h2 id="comentarios-titulo" className={`mb-5 flex items-center gap-2.5 text-[20px] font-black tracking-tight ${k.title}`}>
        {!app && <span aria-hidden className="h-[18px] w-1 rounded-full bg-[#dc2626]" />}
        Comentários{!!page?.total && <span className={`text-[15px] font-medium ${k.soft}`}>({page.total})</span>}
      </h2>
      {page && (
        <>
          {can ? (
            <Form label="Escreva um comentário" onSend={(t) => send(t)} />
          ) : (
            <div className="flex items-center justify-between gap-5">
              <p className={`text-[16px] ${k.body}`}>{page.me === "visitante" ? "Faça login para comentar e interagir." : "Complete seu perfil para comentar."}</p>
              <Link href={`/painel/${page.me === "visitante" ? "login" : "boas-vindas"}?next=${back}`} className={`${main} shrink-0`}>
                {page.me === "visitante" ? "Entrar" : "Completar"}
              </Link>
            </div>
          )}
          {page.comments.length === 0 ? (
            <p className={`mt-6 text-[15px] ${k.soft}`}>Nenhum comentário ainda.</p>
          ) : (
            <ul className="mt-8 space-y-7">
              {page.comments.filter((c) => !c.parent_id).map((c) => {
                const replies = page.comments.filter((r) => r.parent_id === c.id);
                return (
                  <li key={c.id}>
                    {item(c)}
                    {replies.length > 0 && (
                      <ul className="mt-5 space-y-5 pl-[52px] max-sm:pl-7">
                        {replies.map((r) => <li key={r.id}>{item(r)}</li>)}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {page.next && (
            <button onClick={loadMore} disabled={more} className={`mt-8 h-11 w-full rounded-full border text-[14px] font-semibold transition disabled:opacity-50 ${k.more}`}>
              {more ? "Carregando" : "Ver mais comentários"}
            </button>
          )}
        </>
      )}
    </section>
    </Skin.Provider>
  );
}
