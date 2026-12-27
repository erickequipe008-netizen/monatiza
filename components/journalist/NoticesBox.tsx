"use client";

import { useState } from "react";
import Link from "next/link";
import { X, MessageSquareWarning, CheckCircle2, Megaphone } from "lucide-react";
import { useColumnistMessages, KIND_LABEL, timeAgoMsg } from "@/lib/columnistMessages";

export const NOTICE_ICON = { rejeicao: MessageSquareWarning, aprovacao: CheckCircle2, comunicado: Megaphone } as const;
export const NOTICE_TINT: Record<string, string> = {
  rejeicao: "bg-red-50 text-red-600",
  aprovacao: "bg-emerald-50 text-emerald-600",
  comunicado: "bg-[#f4f4f2] text-[#55565c]",
};

/**
 * Notificações novas na tela inicial do painel (estilo celular).
 * Ao abrir ou dispensar, somem daqui e ficam só na aba Avisos.
 */
export default function NoticesBox() {
  const { fresh, markRead, loading } = useColumnistMessages(30);
  const [open, setOpen] = useState<number | null>(null);
  if (loading || fresh.length === 0) return null;
  const shown = fresh.slice(0, 3);

  return (
    <section className="space-y-2">
      {shown.map((m) => {
        const Icon = NOTICE_ICON[m.kind as keyof typeof NOTICE_ICON] ?? Megaphone;
        const expanded = open === m.id;
        return (
          <div key={m.id} className="relative rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <button
              onClick={() => {
                if (expanded) {
                  markRead(m.id); // viu: sai da tela inicial
                  setOpen(null);
                } else setOpen(m.id);
              }}
              className="flex w-full items-start gap-3 p-3.5 pr-10 text-left"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${NOTICE_TINT[m.kind] ?? NOTICE_TINT.comunicado}`}>
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[12px] text-[#8a8b91]">
                  {(KIND_LABEL[m.kind] ?? KIND_LABEL.comunicado).label} · {timeAgoMsg(m.created_at)}
                </span>
                <span className="block truncate text-[14px] font-semibold text-[#1b1b1d]">{m.title}</span>
                {m.body && (
                  <span className={`block text-[13px] text-[#55565c] ${expanded ? "whitespace-pre-line" : "truncate"}`}>{m.body}</span>
                )}
                {expanded && (
                  <Link
                    href={`/dashboard/avisos#aviso-${m.id}`}
                    onClick={() => markRead(m.id)}
                    className="mt-2 inline-block text-[13px] font-medium text-[#1b1b1d] underline underline-offset-2"
                  >
                    Abrir
                  </Link>
                )}
              </span>
            </button>
            <button
              onClick={() => markRead(m.id)}
              aria-label="Dispensar notificação"
              className="absolute right-2 top-2 rounded-full p-1.5 text-[#a1a1a7] hover:bg-black/[0.05] hover:text-[#1b1b1d]"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
      {fresh.length > shown.length && (
        <Link href="/dashboard/avisos" className="block px-1 text-[13px] font-medium text-[#55565c]">
          +{fresh.length - shown.length} notificações
        </Link>
      )}
    </section>
  );
}
