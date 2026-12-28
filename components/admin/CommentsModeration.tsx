"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type Item = { id: number; content: string; status: string; created_at: string; reports: number; author: string; article: { title: string; slug: string } | null };

async function api(body?: object) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/admin/comentarios", {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: body && JSON.stringify(body),
  });
  return res.json();
}

/** Comentários das matérias: denunciados no topo, depois os mais recentes. */
export default function CommentsModeration() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(0);

  const load = useCallback(
    () =>
      api().then((j) => {
        setItems(j.items || []);
        setMsg(j.setup ? "Falta rodar no Supabase o script 0040_acesso_e_comentarios.sql." : j.error || "");
      }),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  async function act(id: number, action: "excluir" | "manter") {
    setBusy(id);
    const j = await api({ id, action });
    setBusy(0);
    if (j.error) return setMsg(j.error);
    load();
  }

  return (
    <section className="mt-14">
      <h2 className="mb-1 text-xl font-black">Comentários das matérias</h2>
      <p className="mb-6 text-sm text-zinc-500">Com 3 denúncias, o comentário sai do ar até você decidir.</p>
      {msg && <p role="alert" className="mb-4 text-sm text-red-600">{msg}</p>}
      {items === null ? (
        <p className="py-8 text-sm text-zinc-500">Carregando</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-sm text-zinc-500">Nenhum comentário.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((c) => (
            <li key={c.id} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
              <p className="text-[13px] text-zinc-500">
                <b>{c.author}</b>, {new Date(c.created_at).toLocaleString("pt-BR")}
                {c.article && <> em <a href={`/noticia/${c.article.slug}#comentarios`} target="_blank" rel="noopener noreferrer" className="underline">{c.article.title}</a></>}
              </p>
              {(c.reports > 0 || c.status === "hidden") && (
                <p className="mt-1 text-[13px] font-bold text-red-600">
                  {c.reports > 0 && `${c.reports} ${c.reports === 1 ? "denúncia" : "denúncias"}`}{c.status === "hidden" && (c.reports ? ", fora do ar" : "Fora do ar")}
                </p>
              )}
              <p className="mt-2 whitespace-pre-line break-words text-[15px]">{c.content}</p>
              <div className="mt-4 flex gap-5 text-sm font-bold">
                <button disabled={busy === c.id} onClick={() => act(c.id, "excluir")} className="text-red-600 disabled:opacity-50">Excluir</button>
                {(c.reports > 0 || c.status === "hidden") && <button disabled={busy === c.id} onClick={() => act(c.id, "manter")} className="disabled:opacity-50">Manter no ar</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
