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
    <div className="max-w-[760px] md:pt-3">
      <h1 className="text-[26px]">Explorar</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar curso" aria-label="Buscar curso" className={`${inputCls} !h-10 !rounded-lg !px-3 !text-[14px] md:max-w-[320px]`} />
        <ThemeFilter courses={courses} value={theme} onChange={setTheme} />
      </div>
      {shown.length ? (
        <ul className="-mx-2 mt-4 space-y-0.5">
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
