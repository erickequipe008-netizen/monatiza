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

const seenKey = (uid: string) => `mz_avisos_vistos_${uid}`; // antigo: "lido até" (data)
const readKey = (uid: string) => `mz_avisos_lidos_${uid}`;
const goneKey = (uid: string) => `mz_avisos_apagados_${uid}`;
const EVENT = "mz-avisos-estado";

type State = { seenAt: number; read: number[]; gone: number[] };

function loadState(uid: string): State {
  const arr = (k: string) => {
    try {
      const v = JSON.parse(localStorage.getItem(k) || "[]");
      return Array.isArray(v) ? (v as number[]) : [];
    } catch {
      return [];
    }
  };
  return { seenAt: Number(localStorage.getItem(seenKey(uid)) || 0), read: arr(readKey(uid)), gone: arr(goneKey(uid)) };
}

/**
 * Avisos do colunista como notificações de celular:
 *  • "não lida" até ele abrir (ou dispensar) — some da tela inicial;
 *  • na aba Avisos fica o histórico, e ele pode apagar uma a uma ou limpar tudo.
 * Lido/apagado fica guardado no aparelho. Sem a tabela no banco, lista vazia.
 */
export function useColumnistMessages(limit = 50) {
  const [messages, setMessages] = useState<ColumnistMessage[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  const [st, setSt] = useState<State>({ seenAt: 0, read: [], gone: [] });
  // estado de quando a tela abriu: o ponto de "nova" continua nesta visita
  const [openSt, setOpenSt] = useState<State>({ seenAt: 0, read: [], gone: [] });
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
      const saved = loadState(id);
      setSt(saved);
      setOpenSt(saved);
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
    const onChange = (e: Event) => setSt((e as CustomEvent<State>).detail);
    window.addEventListener(EVENT, onChange);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, onChange);
    };
  }, [limit]);

  const save = useCallback(
    (next: State) => {
      if (!uid) return;
      localStorage.setItem(readKey(uid), JSON.stringify(next.read.slice(-500)));
      localStorage.setItem(goneKey(uid), JSON.stringify(next.gone.slice(-500)));
      localStorage.setItem(seenKey(uid), String(next.seenAt));
      setSt(next);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
    },
    [uid]
  );

  const readIn = (s: State, m: ColumnistMessage) => s.read.includes(m.id) || new Date(m.created_at).getTime() <= s.seenAt;
  const isUnread = useCallback((m: ColumnistMessage) => !readIn(st, m), [st]);
  const wasUnread = useCallback((m: ColumnistMessage) => !readIn(openSt, m), [openSt]);

  /** Avisos que ele não apagou (histórico da aba Avisos). */
  const visible = messages.filter((m) => !st.gone.includes(m.id));
  /** Ainda não vistos (aparecem na tela inicial). */
  const fresh = visible.filter(isUnread);
  const unread = fresh.length;

  const markRead = useCallback((id: number) => save({ ...st, read: Array.from(new Set([...st.read, id])) }), [save, st]);
  const markAllSeen = useCallback(() => save({ ...st, seenAt: Date.now() }), [save, st]);
  const remove = useCallback(
    (id: number) => save({ ...st, gone: Array.from(new Set([...st.gone, id])), read: Array.from(new Set([...st.read, id])) }),
    [save, st]
  );
  const clearAll = useCallback(
    () => save({ ...st, seenAt: Date.now(), gone: Array.from(new Set([...st.gone, ...messages.map((m) => m.id)])) }),
    [save, st, messages]
  );

  return { messages, visible, fresh, unread, isUnread, wasUnread, markRead, markAllSeen, remove, clearAll, loading };
}

/** "agora", "há 5 min", "há 3 h", "ontem", "12/03". */
export function timeAgoMsg(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  if (h < 48) return "ontem";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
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
