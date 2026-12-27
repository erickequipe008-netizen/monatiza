"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import Cover from "@/components/escola/Cover";
import PaymentReturn from "@/components/escola/PaymentReturn";
import CourseRow, { pctOf } from "@/components/escola/StudentCard";
import { nameOf, StudentPhoto, useStudent } from "@/components/escola/StudentShell";
import Tracks from "@/components/escola/Tracks";
import WeekChart from "@/components/escola/WeekChart";
import type { StudentCourse } from "@/lib/school";

const TABS: { label: string; test: (c: StudentCourse) => boolean }[] = [
  { label: "Todos", test: () => true },
  { label: "Meus cursos", test: (c) => c.open },
  { label: "Em andamento", test: (c) => c.open && c.done > 0 && !c.complete },
  { label: "Concluídos", test: (c) => c.open && c.complete },
];

export default function InicioPage() {
  const { user, courses, plan, last, activity, completions, tracks } = useStudent();
  const router = useRouter();
  const [tab, setTab] = useState(0);
  const [at, setAt] = useState(0);
  const [q, setQ] = useState("");

  const mine = courses.filter((c) => c.open);
  // para continuar: o último aberto primeiro, depois os outros em andamento e os novos
  const todo = mine
    .filter((c) => !c.complete && c.lessons > 0)
    .sort((a, b) => Number(b.id === last) - Number(a.id === last) || Number(b.done > 0) - Number(a.done > 0));
  const now = todo[at % Math.max(1, todo.length)];
  const finished = completions.length;
  const going = mine.filter((c) => c.done > 0 && !c.complete).length;
  const list = courses.filter(TABS[tab].test).sort((a, b) => Number(b.open) - Number(a.open));
  const step = (n: number) => setAt((i) => (i + n + todo.length) % todo.length);
  const arrow = "flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur hover:bg-white/35";

  return (
    <>
      <PaymentReturn />
      {plan.status === "past_due" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1F1F1F] px-4 py-3 text-[14px] text-white">
          <p>O pagamento do seu plano não foi aprovado.</p>
          <Link href="/aluno/conta" className="font-semibold underline underline-offset-4">Trocar cartão</Link>
        </div>
      )}

      <div className="grid gap-x-9 gap-y-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <h1 className="mt-2 text-[28px] md:mt-5 md:text-[34px]">Olá, {nameOf(user).split(" ")[0]}</h1>
          {!now && (
            <p className="mt-2 text-[15px] text-[#444746]">
              {mine.length ? "Você concluiu todos os seus cursos." : <Link href="/escola#cursos" className="underline underline-offset-4">Escolha por onde começar</Link>}
            </p>
          )}

          {now && (
            <div className="relative mt-5 flex min-h-[210px] items-end overflow-hidden rounded-[24px] text-white md:min-h-[240px]">
              <Cover c={now} sizes="(min-width: 768px) 760px, 100vw" className="!absolute inset-0" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="relative flex w-full flex-wrap items-end justify-between gap-4 p-5 md:p-6">
                <div className="min-w-0 flex-1 basis-[200px]">
                  <p className="line-clamp-2 text-[20px] font-medium leading-tight md:text-[24px]">{now.title}</p>
                  <div className="mt-3 flex max-w-[300px] items-center gap-3 text-[13px]">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/35"><span className="block h-full rounded-full bg-white" style={{ width: `${pctOf(now)}%` }} /></span>
                    {pctOf(now)}%
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {todo.length > 1 && (
                    <>
                      <button onClick={() => step(-1)} aria-label="Curso anterior" className={arrow}><ArrowLeft size={16} /></button>
                      <button onClick={() => step(1)} aria-label="Próximo curso" className={arrow}><ArrowRight size={16} /></button>
                    </>
                  )}
                  <Link href={`/aluno/curso/${now.id}`} className="ml-1 inline-flex h-10 items-center rounded-full bg-white px-5 text-[14px] font-medium text-[#1F1F1F] hover:bg-[#E1E3E1]">{now.done ? "Continuar" : "Começar"}</Link>
                </div>
              </div>
            </div>
          )}

          {tracks.length > 0 && (
            <>
              <h2 className="mt-7 text-[20px]">Trilhas</h2>
              <Tracks tracks={tracks.slice(0, 2)} />
              {tracks.length > 2 && <Link href="/aluno/explorar" className="mt-3 inline-block text-[13px] underline underline-offset-4">Ver todas as trilhas</Link>}
            </>
          )}

          <h2 className="mt-7 text-[20px]">Cursos</h2>
          {courses.length > 0 ? (
            <>
              <div className="-mx-5 mt-1.5 flex gap-5 overflow-x-auto px-5 text-[13.5px] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filtrar cursos">
                {TABS.map((t, i) => (
                  <button key={t.label} onClick={() => setTab(i)} aria-pressed={tab === i} className={`shrink-0 py-1.5 ${tab === i ? "font-semibold" : "text-[#5F6368] hover:text-black"}`}>
                    {t.label}
                  </button>
                ))}
              </div>
              {list.length ? (
                <ul className="-mx-2 mt-1.5 space-y-0.5">
                  {list.map((c) => (
                    <li key={c.id}><CourseRow c={c} /></li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-[14px] text-[#444746]">Nenhum curso aqui ainda.</p>
              )}
            </>
          ) : (
            <p className="mt-4 text-[14px] text-[#444746]">Os primeiros cursos ainda não foram publicados.</p>
          )}
        </div>

        <aside className="min-w-0 lg:mt-5">
          <div className="hidden items-center gap-3 lg:flex">
            <form
              role="search"
              className="flex h-10 flex-1 items-center gap-2.5 rounded-full border border-transparent bg-[#F0F4F9] px-3 focus-within:border-black"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(`/aluno/explorar${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
              }}
            >
              <Search size={15} strokeWidth={2.2} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar curso" aria-label="Buscar curso" className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-[#5F6368]" />
            </form>
            <Link href="/aluno/conta" aria-label="Conta"><StudentPhoto user={user} size={36} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:mt-3">
            {[
              [finished, finished === 1 ? "curso concluído" : "cursos concluídos"],
              [going, "em andamento"],
            ].map(([n, label]) => (
              <div key={label} className="flex items-center gap-2.5 rounded-xl bg-[#F0F4F9] px-3.5 py-2.5">
                <span className="esc-display text-[26px]">{n}</span>
                <span className="text-[12.5px] leading-tight">{label}</span>
              </div>
            ))}
          </div>
          <h2 className="mt-7 text-[18px]">Sua semana</h2>
          <p className="mb-2 mt-0.5 text-[13px] text-[#5F6368]">Aulas concluídas por dia</p>
          <WeekChart dates={activity} />
        </aside>
      </div>
    </>
  );
}
