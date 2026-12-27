"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { Thumb } from "@/components/escola/Cover";
import { BookDrawing, StudentDrawing } from "@/components/escola/Drawings";
import PaymentReturn from "@/components/escola/PaymentReturn";
import CourseRow, { pctOf, Ring } from "@/components/escola/StudentCard";
import { nameOf, StudentPhoto, useStudent } from "@/components/escola/StudentShell";
import WeekChart from "@/components/escola/WeekChart";
import { primaryBtn } from "@/components/escola/AuthCard";
import { brl, SCHOOL_PLANS, type StudentCourse } from "@/lib/school";

const TABS: { label: string; test: (c: StudentCourse) => boolean }[] = [
  { label: "Todos", test: () => true },
  { label: "Meus cursos", test: (c) => c.open },
  { label: "Em andamento", test: (c) => c.open && c.done > 0 && c.done < c.lessons },
  { label: "Concluídos", test: (c) => c.open && pctOf(c) === 100 },
];

export default function InicioPage() {
  const { user, courses, plan, last, activity } = useStudent();
  const router = useRouter();
  const [tab, setTab] = useState(0);
  const [at, setAt] = useState(0);
  const [q, setQ] = useState("");

  const mine = courses.filter((c) => c.open);
  // para continuar: o último aberto primeiro, depois os outros em andamento e os novos
  const todo = mine
    .filter((c) => c.done < c.lessons)
    .sort((a, b) => Number(b.id === last) - Number(a.id === last) || Number(b.done > 0) - Number(a.done > 0));
  const now = todo[at % Math.max(1, todo.length)];
  const finished = mine.filter((c) => pctOf(c) === 100).length;
  const going = mine.filter((c) => c.done > 0 && c.done < c.lessons).length;
  const list = courses.filter(TABS[tab].test).sort((a, b) => Number(b.open) - Number(a.open));
  const step = (n: number) => setAt((i) => (i + n + todo.length) % todo.length);
  const arrow = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-black hover:bg-black hover:text-white";

  return (
    <>
      <PaymentReturn />
      {plan.status === "past_due" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black px-5 py-4 text-[16px] text-white">
          <p>O pagamento do seu plano não foi aprovado.</p>
          <Link href="/aluno/conta" className="font-semibold underline underline-offset-4">Trocar cartão</Link>
        </div>
      )}

      <div className="grid gap-x-10 gap-y-7 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0">
          <div className="relative mt-4 flex min-h-[132px] items-center rounded-[22px] bg-[#F4F4F6] px-6 md:mt-9 md:min-h-[150px] md:px-8">
            <div className="max-w-[58%] py-6">
              <h1 className="text-[32px] md:text-[44px]">Olá, {nameOf(user).split(" ")[0]}!</h1>
              <p className="mt-1.5 text-[15px] md:text-[17px]">
                {now ? "Sua próxima aula já está separada." : mine.length ? "Você concluiu todos os seus cursos." : <Link href="/aluno/assinar" className="font-semibold underline underline-offset-4">Escolha um plano para abrir as aulas</Link>}
              </p>
            </div>
            <StudentDrawing className="absolute -right-3 bottom-0 h-[134px] md:right-8 md:h-[196px]" />
          </div>

          {now && (
            <div className="mt-4 flex items-center gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl bg-[#F4F4F6] p-2.5 pr-3 md:pr-4">
                <Thumb c={now} />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[16px] font-bold leading-snug">{now.title}</p>
                  <p className="mt-0.5 truncate text-[14px] text-[#66666E]">{now.done ? `${now.done} de ${now.lessons} aulas` : now.category}</p>
                </div>
                <span className="hidden sm:block"><Ring pct={pctOf(now)} /></span>
                <Link href={`/aluno/curso/${now.id}`} className="inline-flex h-11 shrink-0 items-center rounded-xl bg-black px-5 text-[15px] font-semibold text-white hover:bg-[#2B2B30] md:px-8">
                  {now.done ? "Continuar" : "Começar"}
                </Link>
              </div>
              {todo.length > 1 && (
                <div className="hidden gap-3 md:flex">
                  <button onClick={() => step(-1)} aria-label="Curso anterior" className={arrow}><ArrowLeft size={18} /></button>
                  <button onClick={() => step(1)} aria-label="Próximo curso" className={arrow}><ArrowRight size={18} /></button>
                </div>
              )}
            </div>
          )}

          <h2 className="mt-9 text-[28px] md:text-[32px]">Cursos</h2>
          {courses.length > 0 ? (
            <>
              <div className="-mx-5 mt-3 flex gap-6 overflow-x-auto px-5 text-[15px] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filtrar cursos">
                {TABS.map((t, i) => (
                  <button key={t.label} onClick={() => setTab(i)} aria-pressed={tab === i} className={`shrink-0 py-1.5 ${tab === i ? "font-bold" : "text-[#66666E] hover:text-black"}`}>
                    {t.label}
                  </button>
                ))}
              </div>
              {list.length ? (
                <ul className="mt-3 space-y-3">
                  {list.map((c) => (
                    <li key={c.id}><CourseRow c={c} /></li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-[16px] text-[#55555D]">Nenhum curso aqui ainda.</p>
              )}
            </>
          ) : (
            <p className="mt-4 text-[16px] text-[#55555D]">Os primeiros cursos ainda não foram publicados.</p>
          )}
        </div>

        <aside className="min-w-0 xl:mt-9">
          <div className="hidden items-center gap-4 xl:flex">
            <form
              role="search"
              className="flex h-12 flex-1 items-center gap-3 rounded-xl border-2 border-transparent bg-[#F4F4F6] px-4 focus-within:border-black"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(`/aluno/explorar${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
              }}
            >
              <Search size={19} strokeWidth={2.4} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar curso" aria-label="Buscar curso" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#66666E]" />
            </form>
            <Link href="/aluno/conta" aria-label="Conta"><StudentPhoto user={user} size={46} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-4 xl:mt-4">
            {[
              [finished, finished === 1 ? "curso concluído" : "cursos concluídos"],
              [going, "em andamento"],
            ].map(([n, label]) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-[#F4F4F6] px-5 py-4">
                <span className="esc-display text-[44px]">{n}</span>
                <span className="text-[14px] leading-tight">{label}</span>
              </div>
            ))}
          </div>
          <h2 className="mt-9 text-[24px]">Sua semana</h2>
          <p className="mb-2 mt-1 text-[15px] text-[#66666E]">Aulas concluídas por dia</p>
          <WeekChart dates={activity} />
          {!plan.active && plan.status !== "past_due" && (
            <div className="mt-7 flex items-center gap-3 rounded-[22px] bg-[#F4F4F6] p-6">
              <div className="min-w-0 flex-1">
                <h2 className="text-[24px]">Abra todas as aulas</h2>
                <p className="mt-1.5 text-[15px] leading-snug">Planos a partir de {brl(SCHOOL_PLANS.anual.perMonth)} por mês.</p>
                <Link href="/aluno/assinar" className={`${primaryBtn} mt-4 h-11 px-6`}>Ver planos</Link>
              </div>
              <BookDrawing className="w-[112px] shrink-0" />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
