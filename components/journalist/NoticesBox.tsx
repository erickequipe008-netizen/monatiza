"use client";

import Link from "next/link";
import { Bell, ArrowRight } from "lucide-react";
import { useColumnistMessages, KIND_LABEL, formatMsgDate } from "@/lib/columnistMessages";

/** Caixinha de avisos na tela inicial do painel do colunista (3 mais recentes). */
export default function NoticesBox() {
  const { messages, unread, isUnread, loading } = useColumnistMessages(3);
  if (loading || messages.length === 0) return null;

  return (
    <section className="rounded-3xl bg-white p-5 md:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">
          <Bell size={16} className="text-[#E0263B]" /> Avisos da Redação
          {unread > 0 && (
            <span className="rounded-full bg-[#E0263B] px-2 py-0.5 text-[11px] font-bold text-white">{unread} novo{unread > 1 ? "s" : ""}</span>
          )}
        </h2>
        <Link href="/dashboard/avisos" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#55565c] hover:text-[#1b1b1d]">
          Ver todos <ArrowRight size={13} />
        </Link>
      </div>
      <ul className="divide-y divide-black/[0.06]">
        {messages.map((m) => {
          const k = KIND_LABEL[m.kind] ?? KIND_LABEL.comunicado;
          return (
            <li key={m.id}>
              <Link href="/dashboard/avisos" className="flex items-start gap-3 py-3 first:pt-1 last:pb-0">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isUnread(m) ? "bg-[#E0263B]" : "bg-transparent"}`} />
                <div className="min-w-0">
                  <p className="text-[12px] text-[#8a8b91]">
                    {k.label} · {formatMsgDate(m.created_at)}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[14px] font-medium text-[#1b1b1d]">{m.title}</p>
                  {m.body && <p className="mt-0.5 line-clamp-2 text-[13px] text-[#55565c]">{m.body}</p>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
