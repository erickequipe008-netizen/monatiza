"use client";

import { useState } from "react";
import Link from "next/link";
import { CourseGrid } from "@/components/escola/StudentCard";
import { useStudent } from "@/components/escola/StudentShell";
import { primaryBtn } from "@/components/escola/AuthCard";
import type { StudentCourse } from "@/lib/school";

const TABS: { label: string; test: (c: StudentCourse) => boolean }[] = [
  { label: "Todos", test: () => true },
  { label: "Em andamento", test: (c) => c.pct > 0 && !c.complete },
  { label: "Concluídos", test: (c) => c.complete || !!c.completed_at },
];

export default function MeusCursosPage() {
  const { courses } = useStudent();
  const [tab, setTab] = useState(0);
  const mine = courses.filter((c) => c.open);
  const list = mine.filter(TABS[tab].test);
  return (
    <div className="max-w-[1120px]">
      <h1 className="text-[24px]">Meus cursos</h1>
      {mine.length ? (
        <>
          <div role="group" aria-label="Filtrar" className="mb-6 mt-3 flex gap-6 border-b border-[#DFE1E3] text-[15px]">
            {TABS.map((t, i) => (
              <button key={t.label} onClick={() => setTab(i)} aria-pressed={tab === i} className={`-mb-px border-b-2 py-2.5 ${tab === i ? "border-[#0F0F0F] font-semibold" : "border-transparent text-[#5B6065] hover:text-black"}`}>{t.label}</button>
            ))}
          </div>
          {list.length ? <CourseGrid list={list} /> : <p className="text-[16px] text-[#5B6065]">Nenhum curso aqui ainda.</p>}
        </>
      ) : (
        <>
          <p className="mb-5 mt-3 text-[16px] text-[#5B6065]">Você ainda não tem cursos.</p>
          <Link href="/aluno/explorar" className={primaryBtn}>Explorar cursos</Link>
        </>
      )}
    </div>
  );
}
