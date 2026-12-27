"use client";

import { use } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, Lock } from "lucide-react";
import { useStudent } from "@/components/escola/StudentShell";

const TYPE = { curso: "Curso", modulo: "Módulo", aula: "Aula" };

export default function TrilhaPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { tracks, courses } = useStudent();
  const t = tracks.find((x) => x.id === id);
  if (!t)
    return (
      <div className="py-8">
        <h1 className="text-[26px]">Trilha não encontrada</h1>
        <Link href="/aluno/explorar" className="mt-3 inline-block text-[14px] underline underline-offset-4">Voltar para Explorar</Link>
      </div>
    );
  const next = t.items.findIndex((x) => !x.done);
  return (
    <div className="max-w-[720px] md:pt-3">
      <h1 className="text-[28px] md:text-[34px]">{t.title}</h1>
      {t.description && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#444746]">{t.description}</p>}
      {t.goal && <p className="mt-2 text-[15px] text-[#444746]"><b className="font-semibold text-[#1F1F1F]">Objetivo: </b>{t.goal}</p>}
      <div className="mt-5 flex items-center gap-3 text-[13px] text-[#5F6368]">
        <span className="h-1.5 max-w-[280px] flex-1 overflow-hidden rounded-full bg-[#E1E3E1]"><span className="block h-full rounded-full bg-[#0B57D0]" style={{ width: `${t.pct}%` }} /></span>
        {t.pct}%
      </div>
      <ol className="mt-6 space-y-1">
        {t.items.map((x, i) => {
          const slug = courses.find((c) => c.id === x.course_id)?.slug;
          return (
            <li key={i}>
              <Link href={x.open || !slug ? `/aluno/curso/${x.course_id}` : `/escola/${slug}`} className={`flex items-center gap-3.5 rounded-2xl px-3 py-3 hover:bg-[#F0F4F9] ${i === next ? "bg-[#F0F4F9]" : ""}`}>
                {x.done ? <CheckCircle2 size={20} className="shrink-0 text-[#0B57D0]" aria-label="Concluída" /> : x.open ? <Circle size={20} className="shrink-0 text-[#C4C7C5]" aria-label="A fazer" /> : <Lock size={18} className="shrink-0 text-[#5F6368]" aria-label="Sem acesso" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium leading-snug">{x.title}</span>
                  <span className="text-[13px] text-[#5F6368]">{TYPE[x.type]}{x.type !== "curso" ? `, ${x.course_title}` : ""}</span>
                </span>
                {i === next && <span className="text-[13px] font-medium text-[#0B57D0]">{x.open ? "Próxima etapa" : "Conhecer"}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
