"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/timeAgo";
import { COMMENT_MAX, type ArticleComment, type CommentsPage } from "@/lib/comments";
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

const main = "inline-flex h-11 items-center justify-center rounded-full bg-[#1b1b1b] px-6 text-[14px] font-semibold text-white transition hover:bg-black disabled:opacity-50";
const quiet = "py-1.5 text-[13px] font-medium text-zinc-500 transition hover:text-zinc-900 disabled:opacity-50";

function Photo({ c, size }: { c: ArticleComment; size: number }) {
  return c.author.avatar ? (
    <span className="block shrink-0 overflow-hidden rounded-full bg-zinc-100" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.author.avatar} alt="" loading="lazy" referrerPolicy="no-referrer" className="block !h-full !w-full !max-w-none object-cover" />
    </span>
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-zinc-200 font-semibold text-zinc-600" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {c.author.name.charAt(0).toUpperCase()}
    </span>
  );
}

function Form({ label, onSend, onCancel, autoFocus }: { label: string; onSend: (t: string) => Promise<string | null>; onCancel?: () => void; autoFocus?: boolean }) {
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
        className="block w-full resize-y rounded-xl border border-zinc-300 bg-white px-4 py-3 text-[16px] leading-relaxed text-zinc-900 outline-none placeholder:text-zinc-500 focus:border-zinc-900"
      />
      {err && <p role="alert" className="mt-2 text-[14px] text-[#b91c1c]">{err}</p>}
      <div className="mt-3 flex items-center justify-end gap-5">
        {text.length > COMMENT_MAX - 200 && <span className="mr-auto text-[13px] text-zinc-500">{COMMENT_MAX - text.length} caracteres restantes</span>}
        {onCancel && <button type="button" onClick={onCancel} className={quiet}>Cancelar</button>}
        <button disabled={busy || !text.trim()} className={main}>{busy ? "Publicando" : "Publicar"}</button>
      </div>
    </form>
  );
}

/** Comentários no fim da matéria. Todos leem; comenta quem tem perfil no app. */
export default function ArticleComments({ articleId }: { articleId: number }) {
  const pathname = usePathname();
  const back = encodeURIComponent(`${pathname}#comentarios`);
  const box = useRef<HTMLElement>(null);
  const [page, setPage] = useState<CommentsPage | null>(null);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [more, setMore] = useState(false);

  const load = useCallback(() => call<CommentsPage>("GET", `?artigo=${articleId}`).then((p) => !p.error && setPage(p)), [articleId]);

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
            <span className="font-semibold text-zinc-900">{c.author.name}</span>
            {c.author.verified && <VerifiedBadge tier={c.author.tier} />}
            <time dateTime={c.created_at} className="text-[13px] text-zinc-500">{timeAgo(c.created_at)}</time>
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-[16px] leading-relaxed text-zinc-800">{c.content}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5">
            {asking === c.id ? (
              <>
                <span className="text-[13px] text-zinc-700">{canDelete ? "Excluir este comentário?" : "Denunciar este comentário?"}</span>
                <button onClick={() => (canDelete ? remove(c) : report(c))} className={`${quiet} !text-[#b91c1c]`}>{canDelete ? "Excluir" : "Denunciar"}</button>
                <button onClick={() => setAsking(null)} className={quiet}>Cancelar</button>
              </>
            ) : (
              <>
                {can ? (
                  <button onClick={() => like(c)} aria-pressed={c.liked} className={`${quiet} ${c.liked ? "!text-[#dc2626]" : ""}`}>{c.liked ? "Curtido" : "Curtir"}{c.likes > 0 && ` (${c.likes})`}</button>
                ) : (
                  c.likes > 0 && <span className="py-1.5 text-[13px] text-zinc-500">{c.likes} {c.likes === 1 ? "curtida" : "curtidas"}</span>
                )}
                {can && <button onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className={quiet}>Responder</button>}
                {(canDelete || can) && <button onClick={() => setAsking(c.id)} className={quiet}>{canDelete ? "Excluir" : "Denunciar"}</button>}
              </>
            )}
          </div>
          {note?.id === c.id && <p role="status" className="mt-1 text-[13px] text-zinc-700">{note.text}</p>}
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
    <section ref={box} id="comentarios" aria-labelledby="comentarios-titulo" className="mt-12 min-h-[180px] scroll-mt-[150px] font-sans">
      <h2 id="comentarios-titulo" className="mb-5 flex items-center gap-2.5 text-[20px] font-black tracking-tight text-zinc-950">
        <span aria-hidden className="h-[18px] w-1 rounded-full bg-[#dc2626]" />
        Comentários{!!page?.total && <span className="text-[15px] font-medium text-zinc-500">({page.total})</span>}
      </h2>
      {page && (
        <>
          {can ? (
            <Form label="Escreva um comentário" onSend={(t) => send(t)} />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-zinc-100 p-5">
              <p className="text-[15px] text-zinc-800">{page.me === "visitante" ? "Entre com sua conta do app para comentar." : "Complete seu perfil no app para comentar."}</p>
              {page.me === "visitante" ? (
                <div className="flex items-center gap-5">
                  <Link href={`/painel/login?next=${back}`} className={main}>Entrar</Link>
                  <Link href={`/painel/cadastro?next=${back}`} className={`${quiet} !text-[14px] !text-zinc-900 underline underline-offset-4`}>Criar conta</Link>
                </div>
              ) : (
                <Link href={`/painel/boas-vindas?next=${back}`} className={main}>Completar perfil</Link>
              )}
            </div>
          )}
          {page.comments.length === 0 ? (
            <p className="mt-6 text-[15px] text-zinc-500">Ainda não há comentários nesta matéria.</p>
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
            <button onClick={loadMore} disabled={more} className="mt-8 h-11 w-full rounded-full border border-zinc-300 text-[14px] font-semibold text-zinc-900 transition hover:border-zinc-900 disabled:opacity-50">
              {more ? "Carregando" : "Ver mais comentários"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
