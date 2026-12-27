"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Circle, ClipboardCheck, Lock } from "lucide-react";
import Cover from "@/components/escola/Cover";
import { schoolApi, useStudent } from "@/components/escola/StudentShell";
import { primaryBtn } from "@/components/escola/AuthCard";
import { hours, LEVELS, type Lesson, type Material, type Module, type Progress } from "@/lib/lmsCore";
import { plural } from "@/lib/school";

type Tree = {
  modules: Module[];
  materials: Material[];
  quizzes: { id: number; module_id: number | null; title: string; attempts: { passed: boolean | null }[] }[];
  progress: Progress;
  unlocked: boolean;
  done: number[] | null;
};
const KIND: Record<string, string> = { pdf: "Leitura", audio: "Áudio", texto: "Leitura" };

/** Página do curso: informações, progresso e a lista de aulas. */
export default function CursoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { courses } = useStudent();
  const c = courses.find((x) => x.id === id);
  const [t, setT] = useState<Tree | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    schoolApi<Tree>(`/api/cursos/${id}/aulas`).then(({ ok, json }) => (ok ? setT(json) : setErr(json.error || "Não foi possível abrir o curso.")));
  }, [id]);

  if (!c)
    return (
      <>
        <h1 className="text-[24px]">Curso não encontrado</h1>
        <Link href="/aluno" className="mt-3 inline-block text-[16px] underline underline-offset-4">Voltar para o início</Link>
      </>
    );
  const room = `/aluno/curso/${id}/aula`;
  const facts = [plural(c.lessons, "aula", "aulas"), hours(c.workload_minutes), c.level && LEVELS[c.level], t && t.materials.length > 0 && plural(t.materials.length, "material", "materiais")].filter(Boolean) as string[];
  const single = !!t && t.modules.length === 1 && t.modules[0].id < 0;

  return (
    <div className="max-w-[980px]">
      <section className="grid gap-6 sm:grid-cols-[230px_1fr] sm:gap-8">
        <Cover c={c} sizes="230px" className="aspect-square w-full max-w-[230px] rounded-xl" />
        <div className="flex flex-col items-start sm:py-2">
          <p className="text-[15px] text-[#6B7075]">{c.category || "Curso online"}</p>
          <h1 className="mt-1 text-[28px] md:text-[34px]">{c.title}</h1>
          {c.description && <p className="mt-3 max-w-[60ch] text-[16px] leading-relaxed text-[#44484C]">{c.description}</p>}
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-[#44484C]">{facts.map((x) => <li key={x}>{x}</li>)}</ul>
          {c.open && (
            <div className="mt-5 flex w-full max-w-[340px] items-center gap-3 text-[14px]">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#E7E7E4]"><span className="block h-full bg-[#0F0F0F]" style={{ width: `${c.pct}%` }} /></span>
              {c.pct}%
            </div>
          )}
          <Link href={c.open ? room : `/escola/${c.slug}`} className={`${primaryBtn} mt-6`}>{!c.open ? "Mostrar detalhes" : c.complete ? "Rever curso" : c.pct ? "Continuar" : "Começar"}</Link>
        </div>
      </section>

      {err && <p role="alert" className="mt-8 text-[16px] text-[#B3261E]">{err}</p>}
      {t && !single && (
        <section className="mt-10">
          <h2 className="text-[20px]">Aulas</h2>
          <div className="mt-4 space-y-3">
            {t.modules.map((m, i) => {
              const st = t.progress.modules[m.id];
              const lock = !t.unlocked || st?.locked;
              return (
                <details key={m.id} open={i === 0 || (!st?.complete && !st?.locked)} className="group rounded-xl border border-[#C9CCD0]">
                  <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-semibold leading-snug">{i + 1}. {m.title}</span>
                      <span className="mt-0.5 block text-[14px] text-[#5B6065]">{st?.locked ? "Conclua o módulo anterior" : t.unlocked ? `${st?.done ?? 0} de ${plural(st?.required ?? m.lessons.length, "aula", "aulas")}` : plural(m.lessons.length, "aula", "aulas")}</span>
                    </span>
                    {lock ? <Lock size={17} className="text-[#6B7075]" /> : <ChevronDown size={20} className="transition-transform group-open:rotate-180" />}
                  </summary>
                  <ul className="border-t border-[#E3E5E7] py-1.5">
                    {m.description && <li className="px-5 py-2.5 text-[15px] leading-relaxed text-[#44484C]">{m.description}</li>}
                    {m.lessons.map((l: Lesson) => {
                      const ok = t.done?.includes(l.id);
                      const row = (
                        <>
                          {lock ? <Lock size={17} className="shrink-0 text-[#9BA0A5]" aria-label="Bloqueada" /> : ok ? <CheckCircle2 size={19} className="shrink-0" aria-label="Concluída" /> : <Circle size={19} className="shrink-0 text-[#B9BDC1]" aria-label="A fazer" />}
                          <span className="min-w-0 flex-1 text-[16px] leading-snug">{l.title}</span>
                          <span className="shrink-0 text-[14px] text-[#6B7075]">{l.duration_minutes ? `${l.duration_minutes} min` : KIND[l.kind] ?? "Vídeo"}</span>
                        </>
                      );
                      return <li key={l.id}>{lock ? <span className="flex items-center gap-3.5 px-5 py-3 text-[#6B7075]">{row}</span> : <Link href={`${room}?aula=${l.id}`} className="flex items-center gap-3.5 px-5 py-3 hover:bg-[#F9F9F8]">{row}</Link>}</li>;
                    })}
                  </ul>
                </details>
              );
            })}
            {t.quizzes.length > 0 && (
              <p className="flex items-center gap-2.5 px-1 pt-1 text-[15px] text-[#44484C]"><ClipboardCheck size={18} /> {plural(t.quizzes.filter((q) => q.attempts.some((a) => a.passed)).length, "avaliação concluída", "avaliações concluídas")} de {t.quizzes.length}</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
