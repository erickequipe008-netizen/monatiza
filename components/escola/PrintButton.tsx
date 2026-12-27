"use client";

import { primaryBtn } from "@/components/escola/AuthCard";

export default function PrintButton() {
  return <button onClick={() => window.print()} className={`${primaryBtn} print:hidden`}>Salvar em PDF ou imprimir</button>;
}
