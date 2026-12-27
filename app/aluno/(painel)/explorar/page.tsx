"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ThemeFilter } from "@/components/escola/Catalog";
import CourseRow from "@/components/escola/StudentCard";
import { inputCls } from "@/components/escola/AuthCard";
import { useStudent } from "@/components/escola/StudentShell";

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function Explorar() {
  const { courses } = useStudent();
  const [theme, setTheme] = useState<string | null>(null);
  const [q, setQ] = useState(useSearchParams().get("q") || "");
  const term = plain(q.trim());
  const shown = courses.filter((c) => (!theme || c.category === theme) && (!term || plain(`${c.title} ${c.description || ""}`).includes(term)));

  return (
    <div className="max-w-[860px] md:pt-5">
      <h1 className="text-[42px] md:text-[56px]">Explorar</h1>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar curso" aria-label="Buscar curso" className={`${inputCls} md:max-w-[320px]`} />
        <ThemeFilter courses={courses} value={theme} onChange={setTheme} />
      </div>
      {shown.length ? (
        <ul className="mt-6 space-y-3">
          {shown.map((c) => (
            <li key={c.id}><CourseRow c={c} /></li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-[16px] text-[#55555D]">{courses.length ? "Nenhum curso encontrado. Tente outra palavra ou outro tema." : "Os primeiros cursos ainda não foram publicados."}</p>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Explorar />
    </Suspense>
  );
}
