"use client";

import { Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export function Spinner() {
  return (
    <div className="flex justify-center py-16 text-zinc-400">
      <Loader2 className="animate-spin" size={22} />
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
}: {
  icon?: LucideIcon;
  title: string;
  /** mantido por compatibilidade; o visual minimalista não mostra texto extra */
  hint?: string;
}) {
  return (
    <div className="py-16 text-center">
      {Icon && <Icon size={30} strokeWidth={1.6} className="mx-auto mb-3 text-zinc-600" />}
      <p className="text-[15px] font-semibold text-zinc-400">{title}</p>
    </div>
  );
}

/** Cabeçalho de página no estilo X: só o título, sem selo nem descrição. */
export function PageHeader({
  title,
}: {
  /** mantido por compatibilidade (não exibido) */
  eyebrow?: React.ReactNode;
  title: string;
  /** mantido por compatibilidade (não exibido) */
  subtitle?: string;
}) {
  return (
    <header className="mb-5">
      <h1 className="text-[22px] font-extrabold tracking-tight md:text-[26px]">{title}</h1>
    </header>
  );
}
