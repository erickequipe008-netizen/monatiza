"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Bell, MessageSquareWarning, CheckCircle2, Megaphone } from "lucide-react";
import { useColumnistMessages, KIND_LABEL, formatMsgDate } from "@/lib/columnistMessages";

const ICON = { rejeicao: MessageSquareWarning, aprovacao: CheckCircle2, comunicado: Megaphone } as const;

// Links soltos no texto do aviso viram clicáveis.
function Linkify({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="text-[#E0263B] underline underline-offset-2 break-all">
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

export default function AvisosPage() {
  const { messages, loading, wasUnread, markAllSeen } = useColumnistMessages(100);

  // abrir a aba conta como "lido" (o destaque some na próxima visita)
  useEffect(() => {
    if (!loading) markAllSeen();
  }, [loading, markAllSeen]);

  return (
    <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-10">
      <div className="mb-6">
        <h1 className="text-[26px] md:text-[30px] font-semibold tracking-tight">Avisos</h1>
        <p className="mt-1 text-[15px] text-[#55565c]">
          Retorno da Redação sobre suas matérias e comunicados para os colunistas.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-[#8a8b91]">Carregando…</p>
      ) : messages.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center">
          <Bell size={32} className="mx-auto mb-3 text-[#c9c9cc]" />
          <p className="font-semibold">Nenhum aviso por enquanto.</p>
          <p className="mt-1 text-[14px] text-[#8a8b91]">Quando a Redação responder ou mandar novidades, aparece aqui.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => {
            const k = KIND_LABEL[m.kind] ?? KIND_LABEL.comunicado;
            const Icon = ICON[m.kind as keyof typeof ICON] ?? Megaphone;
            const fresh = wasUnread(m);
            return (
              <li key={m.id} id={`aviso-${m.id}`} className={`scroll-mt-24 rounded-3xl bg-white p-5 md:p-6 ${fresh ? "ring-2 ring-[#E0263B]/25" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${k.cls}`}>
                    <Icon size={13} /> {k.label}
                  </span>
                  {m.user_id === null && (
                    <span className="rounded-full bg-[#f4f4f2] px-2.5 py-1 text-[12px] text-[#8a8b91]">Para todos</span>
                  )}
                  {fresh && <span className="rounded-full bg-[#E0263B] px-2 py-0.5 text-[11px] font-bold text-white">Novo</span>}
                  <span className="ml-auto text-[12px] text-[#8a8b91]">{formatMsgDate(m.created_at)}</span>
                </div>
                <h2 className="mt-3 text-[17px] font-semibold leading-snug">{m.title}</h2>
                {m.body && (
                  <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[#3a3b40]">
                    <Linkify text={m.body} />
                  </p>
                )}
                {m.kind === "rejeicao" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/dashboard/novo" className="inline-flex h-9 items-center rounded-full bg-[#1b1b1d] px-4 text-[13px] font-medium text-white hover:bg-black">
                      Escrever nova versão
                    </Link>
                    <Link href="/dashboard/cursos" className="inline-flex h-9 items-center rounded-full bg-[#f4f4f2] px-4 text-[13px] font-medium text-[#1b1b1d] hover:bg-[#ecebe8]">
                      Ver os cursos
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
