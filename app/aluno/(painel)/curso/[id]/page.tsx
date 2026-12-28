"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, ChevronDown, Circle, ClipboardCheck, Lock } from "lucide-react";
import Cover from "@/components/escola/Cover";
import TrialButton from "@/components/escola/TrialButton";
import { schoolApi, useStudent } from "@/components/escola/StudentShell";
import { primaryBtn } from "@/components/escola/AuthCard";
import { hours, LEVELS, type Lesson, type Material, type Module, type Progress } from "@/lib/lmsCore";
import { brl, dateBR, plural, TRIAL_DAYS, type CourseInfo } from "@/lib/school";

type Tree = {
  info: CourseInfo & { materials: number };
  course: { certificate: boolean };
  modules: (Module & { hidden?: boolean })[];
  materials: Material[];
  quizzes: { id: number; module_id: number | null; title: string; attempts: { passed: boolean | null }[] }[];
  progress: Progress;
  unlocked: boolean;
  done: number[] | null;
};
const KIND: Record<string, string> = { pdf: "Leitura", audio: "Áudio", texto: "Leitura" };

/** Página do curso: apresentação completa, preço, progresso e a lista de aulas. */
export default function CursoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { courses, plan } = useStudent();
  const c = courses.find((x) => x.id === id);
  const [t, setT] = useState<Tree | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    schoolApi<Tree>(`/api/cursos/${id}/aulas`).then(({ ok, json }) => (ok ? setT(json) : setErr(json.error || "Não foi possível abrir o curso.")));
  }, [id, c?.open]); // liberou (teste ou compra): busca de novo

  if (!c)
    return (
      <>
        <h1 className="text-[24px]">Curso não encontrado</h1>
        <Link href="/aluno" className="mt-3 inline-block text-[16px] underline underline-offset-4">Voltar para o início</Link>
      </>
    );
  const room = `/aluno/curso/${id}/aula`;
  const facts = [plural(c.lessons, "aula", "aulas"), hours(c.workload_minutes), c.level && LEVELS[c.level], t && t.info.materials > 0 && plural(t.info.materials, "material", "materiais"), t?.course.certificate && "Com certificado"].filter(Boolean) as string[];
  const about = t ? ([["Objetivo", t.info.objective], ["Para quem é", t.info.target_audience], ["Pré-requisitos", t.info.prerequisites]] as const).filter((x) => x[1]) : [];
  const teacher = t?.info.instructor;
  const outline = "inline-flex h-12 items-center justify-center rounded-md px-6 text-[16px] font-semibold transition-colors";
  // no plano, avulso ou os dois
  const trial = plan.canTrial && !c.open;
  const buy = (dark: boolean) => {
    const second = `${outline} border ${dark ? "border-white/60 hover:border-white" : "border-[#C9CCD0] hover:border-[#0F0F0F]"}`;
    return (
    <div className="mt-6 flex flex-wrap gap-3">
      {trial && <TrialButton id={id} className={dark ? `${outline} bg-white text-[#0F0F0F] hover:bg-[#E7E7E4]` : primaryBtn}>Testar grátis por {TRIAL_DAYS} dias</TrialButton>}
      {c.in_plan && <Link href="/aluno/planos" className={trial ? second : dark ? `${outline} bg-white text-[#0F0F0F] hover:bg-[#E7E7E4]` : primaryBtn}>Ver planos</Link>}
      {c.price_cents && <Link href={`/aluno/assinar?curso=${id}`} className={c.in_plan || trial ? second : dark ? `${outline} bg-white text-[#0F0F0F] hover:bg-[#E7E7E4]` : primaryBtn}>Comprar {c.in_plan ? "só este " : ""}por {brl(c.price_cents)}</Link>}
    </div>
    );
  };
  const single = !!t && t.modules.length === 1 && t.modules[0].id < 0;

  return (
    <div className="max-w-[980px]">
      <section className="relative isolate overflow-hidden rounded-xl bg-[#0F0F0F] p-5 text-white md:p-9">
        <Cover c={c} sizes="100vw" className="!absolute -inset-16 -z-10 opacity-35 blur-3xl" />
        <div className="grid items-center gap-6 md:grid-cols-[1.3fr_1fr] md:gap-10">
          <Cover c={c} sizes="(min-width: 768px) 380px, 100vw" className="aspect-square w-full max-w-[380px] rounded-xl md:order-last" />
          <div>
            <p className="text-[15px] text-white/75">{c.category || "Curso online"}</p>
            <h1 className="mt-1 text-[30px] text-balance md:text-[42px]">{c.title}</h1>
            {c.description && <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-white/90">{c.description}</p>}
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-white/80">{facts.map((x) => <li key={x}>{x}</li>)}</ul>
            {c.open ? (
              <>
                <div className="mt-5 flex w-full max-w-[340px] items-center gap-3 text-[14px]">
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/25"><span className="block h-full bg-white" style={{ width: `${c.pct}%` }} /></span>
                  {c.pct}%
                </div>
                <Link href={room} className={`${outline} mt-6 bg-white text-[#0F0F0F] hover:bg-[#E7E7E4]`}>{c.complete ? "Rever curso" : c.pct ? "Continuar" : "Começar"}</Link>
                {c.trial && plan.trial && <p className="mt-4 text-[15px] text-white/80">Teste grátis até {dateBR(plan.trial.until)}</p>}
              </>
            ) : (
              buy(true)
            )}
          </div>
        </div>
      </section>

      {err && <p role="alert" className="mt-8 text-[16px] text-[#B3261E]">{err}</p>}
      {t && (t.info.presentation || about.length > 0 || t.info.skills.length > 0) && (
        <section className="mt-10 max-w-[760px] space-y-6 text-[16px] leading-relaxed text-[#44484C]">
          <h2 className="text-[20px] text-[#0F0F0F]">Sobre o curso</h2>
          {t.info.presentation && <p className="!mt-3 whitespace-pre-line">{t.info.presentation}</p>}
          {about.map(([k, x]) => <div key={k}><h3 className="text-[17px] font-semibold text-[#0F0F0F]">{k}</h3><p className="mt-1 whitespace-pre-line">{x}</p></div>)}
          {t.info.skills.length > 0 && (
            <div>
              <h3 className="text-[17px] font-semibold text-[#0F0F0F]">O que você vai desenvolver</h3>
              <ul className="mt-2 space-y-1.5">{t.info.skills.map((x) => <li key={x} className="flex gap-3"><Check size={19} className="mt-1 shrink-0 text-[#0F0F0F]" /> {x}</li>)}</ul>
            </div>
          )}
        </section>
      )}

      {t && !single && (
        <section className="mt-10">
          <h2 className="text-[20px]">{c.open ? "Aulas" : "Conteúdo do curso"}</h2>
          <div className="mt-4 space-y-3">
            {t.modules.map((m, i) => {
              if (m.hidden)
                return (
                  <div key={m.id} className="flex items-center justify-between gap-4 rounded-xl border border-[#C9CCD0] px-5 py-4 text-[#5B6065]">
                    <span className="text-[17px] font-semibold leading-snug">{i + 1}. {m.title}</span>
                    <Lock size={17} className="shrink-0" aria-label="Disponível para alunos" />
                  </div>
                );
              const st = t.progress.modules[m.id];
              const lock = !t.unlocked || st?.locked;
              return (
                <details key={m.id} open={i === 0 || (!st?.complete && !st?.locked)} className="group rounded-xl border border-[#C9CCD0]">
                  <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-semibold leading-snug">{i + 1}. {m.title}</span>
                      <span className="mt-0.5 block text-[14px] text-[#5B6065]">{st?.locked ? "Conclua o módulo anterior" : t.unlocked ? `${st?.done ?? 0} de ${plural(st?.required ?? m.lessons.length, "aula", "aulas")}` : plural(m.lessons.length, "aula", "aulas")}</span>
                    </span>
                    {t.unlocked && lock ? <Lock size={17} className="text-[#6B7075]" /> : <ChevronDown size={20} className="transition-transform group-open:rotate-180" />}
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

      {teacher && (
        <section className="mt-10 max-w-[760px]">
          <h2 className="text-[20px]">Quem ensina</h2>
          <div className="mt-4 flex items-start gap-5">
            {teacher.photo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={teacher.photo_url} alt="" loading="lazy" className="size-[72px] shrink-0 rounded-full object-cover" />
            )}
            <div>
              <p className="text-[17px] font-semibold">{teacher.name}</p>
              {teacher.role && <p className="text-[15px] text-[#5B6065]">{teacher.role}</p>}
              {teacher.bio && <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed text-[#44484C]">{teacher.bio}</p>}
            </div>
          </div>
        </section>
      )}

      {(!c.open || c.trial) && (c.in_plan || c.price_cents) && (
        <section className="mt-10 rounded-xl bg-[#F5F5F4] p-6 md:p-8">
          <h2 className="text-[20px]">{c.in_plan ? "Este curso faz parte dos planos" : "Este curso é vendido à parte"}</h2>
          <p className="mt-2 text-[16px] text-[#44484C]">{c.in_plan ? "Com um plano, você assiste a este e a todos os outros cursos incluídos." : "Você paga uma vez e ele fica na sua conta."}</p>
          {buy(false)}
        </section>
      )}
    </div>
  );
}
