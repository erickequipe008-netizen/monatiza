"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Megaphone, Trash2, X } from "lucide-react";
import { useColumnistMessages, KIND_LABEL, timeAgoMsg } from "@/lib/columnistMessages";
import { NOTICE_ICON, NOTICE_TINT } from "@/components/journalist/NoticesBox";

// Links soltos no texto do aviso viram clicáveis.
function Linkify({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 break-all">
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

/** Central de notificações do colunista: histórico compacto, abrir, apagar e limpar tudo. */
export default function AvisosPage() {
  const { visible, loading, wasUnread, markAllSeen, remove, clearAll } = useColumnistMessages(100);
  const [open, setOpen] = useState<number | null>(null);

  // abrir a aba conta como visto; o ponto de "nova" continua nesta visita
  useEffect(() => {
    if (loading) return;
    markAllSeen();
    const id = Number(window.location.hash.replace("#aviso-", ""));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) setOpen(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 py-8 md:py-10">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-[26px] md:text-[30px] font-semibold tracking-tight">Avisos</h1>
        {visible.length > 0 && (
          <button
            onClick={() => confirm("Apagar todas as notificações?") && clearAll()}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[#55565c] hover:bg-black/[0.05] hover:text-[#1b1b1d]"
          >
            <Trash2 size={14} /> Limpar tudo
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-[#8a8b91]">Carregando…</p>
      ) : visible.length === 0 ? (
        <div className="py-16 text-center">
          <Bell size={28} className="mx-auto mb-2 text-[#c9c9cc]" />
          <p className="text-[15px] text-[#8a8b91]">Nenhuma notificação</p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-2xl bg-white">
          {visible.map((m) => {
            const Icon = NOTICE_ICON[m.kind as keyof typeof NOTICE_ICON] ?? Megaphone;
            const expanded = open === m.id;
            return (
              <li key={m.id} id={`aviso-${m.id}`} className="group relative scroll-mt-24 border-b border-black/[0.05] last:border-0">
                <button onClick={() => setOpen(expanded ? null : m.id)} className="flex w-full items-start gap-3 px-4 py-3.5 pr-11 text-left">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${NOTICE_TINT[m.kind] ?? NOTICE_TINT.comunicado}`}>
                    <Icon size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[12px] text-[#8a8b91]">
                      {wasUnread(m) && <span className="h-2 w-2 rounded-full bg-[#E0263B]" />}
                      {(KIND_LABEL[m.kind] ?? KIND_LABEL.comunicado).label} · {timeAgoMsg(m.created_at)}
                    </span>
                    <span className={`block text-[14px] font-semibold text-[#1b1b1d] ${expanded ? "" : "truncate"}`}>{m.title}</span>
                    {m.body && (
                      <span className={`block text-[13.5px] leading-relaxed text-[#55565c] ${expanded ? "mt-1 whitespace-pre-line" : "truncate"}`}>
                        {expanded ? <Linkify text={m.body} /> : m.body}
                      </span>
                    )}
                  </span>
                </button>
                {expanded && m.kind === "rejeicao" && (
                  <div className="flex flex-wrap gap-2 px-4 pb-4 pl-16">
                    <Link href="/dashboard/novo" className="inline-flex h-8 items-center rounded-full bg-[#1b1b1d] px-3.5 text-[12.5px] font-medium text-white">
                      Escrever nova versão
                    </Link>
                    <Link href="/dashboard/cursos" className="inline-flex h-8 items-center rounded-full bg-[#f4f4f2] px-3.5 text-[12.5px] font-medium text-[#1b1b1d]">
                      Ver os cursos
                    </Link>
                  </div>
                )}
                <button
                  onClick={() => remove(m.id)}
                  aria-label="Apagar notificação"
                  className="absolute right-2.5 top-3 rounded-full p-1.5 text-[#a1a1a7] hover:bg-black/[0.05] hover:text-[#1b1b1d]"
                >
                  <X size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
