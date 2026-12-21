"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export type ColumnistMessage = {
  id: number;
  user_id: string | null;
  kind: "comunicado" | "rejeicao" | "aprovacao" | string;
  title: string;
  body: string | null;
  article_id: number | null;
  created_at: string;
};

const seenKey = (uid: string) => `mz_avisos_vistos_${uid}`;
const EVENT = "mz-avisos-vistos";

/**
 * Avisos do colunista (rejeições com feedback, publicações e comunicados).
 * "Não lido" = mais novo que a última vez que ele abriu a aba Avisos
 * (guardado no aparelho). Sem a tabela no banco, devolve lista vazia.
 */
export function useColumnistMessages(limit = 50) {
  const [messages, setMessages] = useState<ColumnistMessage[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  const [seenAt, setSeenAt] = useState(0);
  // valor de quando a tela abriu: o selo "Novo" continua visível nesta visita
  const [seenAtOpen, setSeenAtOpen] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const id = session?.user.id ?? null;
      if (!alive) return;
      setUid(id);
      if (!id) {
        setLoading(false);
        return;
      }
      const saved = Number(localStorage.getItem(seenKey(id)) || 0);
      setSeenAt(saved);
      setSeenAtOpen(saved);
      // RLS: só volta o que é dele + comunicados gerais (user_id nulo)
      const { data } = await supabase
        .from("columnist_messages")
        .select("id, user_id, kind, title, body, article_id, created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (!alive) return;
      setMessages((data as ColumnistMessage[]) || []);
      setLoading(false);
    })();
    const onSeen = (e: Event) => setSeenAt((e as CustomEvent<number>).detail);
    window.addEventListener(EVENT, onSeen);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, onSeen);
    };
  }, [limit]);

  const isUnread = useCallback((m: ColumnistMessage) => new Date(m.created_at).getTime() > seenAt, [seenAt]);
  const wasUnread = useCallback((m: ColumnistMessage) => new Date(m.created_at).getTime() > seenAtOpen, [seenAtOpen]);
  const unread = messages.filter(isUnread).length;

  const markAllSeen = useCallback(() => {
    if (!uid) return;
    const now = Date.now();
    localStorage.setItem(seenKey(uid), String(now));
    window.dispatchEvent(new CustomEvent(EVENT, { detail: now }));
  }, [uid]);

  return { messages, unread, isUnread, wasUnread, markAllSeen, loading };
}

export const KIND_LABEL: Record<string, { label: string; cls: string }> = {
  rejeicao: { label: "Matéria não aprovada", cls: "bg-red-50 text-red-700" },
  aprovacao: { label: "Matéria publicada", cls: "bg-emerald-50 text-emerald-700" },
  comunicado: { label: "Comunicado da Redação", cls: "bg-[#f4f4f2] text-[#55565c]" },
};

export function formatMsgDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }) +
    " às " +
    d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(":", "h");
}
