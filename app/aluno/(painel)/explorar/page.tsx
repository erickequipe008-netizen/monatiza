"use client";

import { useState } from "react";
import { ThemeFilter } from "@/components/escola/Catalog";
import StudentCard, { cardGrid } from "@/components/escola/StudentCard";
import { inputCls } from "@/components/escola/AuthCard";
import { useStudent } from "@/components/escola/StudentShell";

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function ExplorarPage() {
  const { courses } = useStudent();
  const [theme, setTheme] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const term = plain(q.trim());
  const shown = courses.filter((c) => (!theme || c.category === theme) && (!term || plain(`${c.title} ${c.description || ""}`).includes(term)));

  return (
    <>
      <h1 className="text-[32px] font-bold tracking-[-0.03em] md:text-[44px]">Explorar</h1>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar curso" aria-label="Buscar curso" className={`${inputCls} md:max-w-[320px]`} />
        <ThemeFilter courses={courses} value={theme} onChange={setTheme} />
      </div>
      {shown.length ? (
        <ul className={`mt-9 ${cardGrid}`}>
          {shown.map((c) => (
            <li key={c.id}><StudentCard c={c} /></li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-[17px] text-[#46534E]">{courses.length ? "Nenhum curso encontrado. Tente outra palavra ou outro tema." : "Os primeiros cursos ainda não foram publicados."}</p>
      )}
    </>
  );
}
