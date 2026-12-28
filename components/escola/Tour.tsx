"use client";

import { useState } from "react";
import Tela, { type View } from "@/components/escola/Telas";
import type { Featured, SchoolCourse } from "@/lib/school";

const TABS: { view: View; label: string; text: string }[] = [
  { view: "inicio", label: "Início", text: "É a primeira tela de uma conta nova. Quando você começa a estudar, os cursos em andamento aparecem no topo. O menu leva a trilhas, compras e certificados." },
  { view: "curso", label: "Página do curso", text: "Antes de começar, veja do que o curso trata, quantas aulas tem e como os módulos estão divididos. A barra mostra quanto você já concluiu." },
  { view: "aula", label: "Sala de aula", text: "O vídeo ou a leitura fica em destaque e a lista de aulas, ao lado. Materiais de apoio e avaliações aparecem junto da aula ou do módulo." },
  { view: "conta", label: "Minha conta", text: "Atualize foto, nome, e-mail e senha, e cuide da assinatura. O cancelamento do plano mensal é feito aqui." },
  { view: "certificado", label: "Certificado", text: "Nos cursos com certificado, você emite o documento ao concluir as aulas e avaliações obrigatórias. Cada um tem um código para conferência." },
];

/** Passeio pelo painel do aluno, uma tela por vez. */
export default function Tour({ f, courses }: { f: Featured; courses: SchoolCourse[] }) {
  const [on, setOn] = useState(1);
  const t = TABS[on];
  const keys = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (on + d + TABS.length) % TABS.length;
    setOn(n);
    document.getElementById(`tour-${n}`)?.focus();
  };
  return (
    <div className="mt-9 grid gap-7 md:mt-14 lg:grid-cols-[290px_1fr] lg:gap-12">
      <div role="tablist" aria-label="Telas do painel" onKeyDown={keys} className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-1 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {TABS.map((x, i) => (
          <button key={x.view} id={`tour-${i}`} role="tab" aria-selected={on === i} aria-controls="tour-tela" tabIndex={on === i ? 0 : -1} onClick={() => setOn(i)} className={`shrink-0 rounded-full px-5 py-3 text-left text-[16px] transition-colors lg:rounded-2xl lg:py-4 lg:text-[18px] ${on === i ? "bg-white font-medium text-[#1F1F1F]" : "bg-white/10 text-white/80 hover:text-white lg:bg-transparent"}`}>
            {x.label}
          </button>
        ))}
      </div>
      <div id="tour-tela" role="tabpanel" aria-labelledby={`tour-${on}`}>
        <p className="mb-6 min-h-[78px] max-w-[62ch] text-[17px] leading-relaxed text-white/85 lg:min-h-0 lg:text-[18px]">{t.text}</p>
        <Tela view={t.view} f={f} courses={courses} className="max-md:hidden" />
        <Tela view={t.view} f={f} courses={courses} m className="mx-auto max-w-[330px] !bg-[#3C4043] md:hidden" />
      </div>
    </div>
  );
}
