"use client";

import { useState } from "react";
import Link from "next/link";
import Cover from "@/components/escola/Cover";
import { plural, type SchoolCourse } from "@/lib/school";

/** Catálogo da página de vendas. */
export default function Catalog({ courses }: { courses: SchoolCourse[] }) {
  const [theme, setTheme] = useState<string | null>(null);
  const shown = theme ? courses.filter((c) => c.category === theme) : courses;
  return (
    <section id="cursos" className="mx-auto max-w-[1240px] scroll-mt-[120px] px-5 py-20 md:px-8 md:py-32">
      <h2 className="text-center text-[38px] md:text-[60px]">Conheça os cursos</h2>
      <div className="mt-6 flex justify-center"><ThemeFilter courses={courses} value={theme} onChange={setTheme} /></div>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6">
        {shown.map((c) => (
          <li key={c.id}><CourseCard c={c} /></li>
        ))}
      </ul>
    </section>
  );
}

export function CourseCard({ c }: { c: SchoolCourse }) {
  return (
    <Link href={`/escola/${c.slug}`} className="group block">
      <Cover c={c} className="aspect-square w-full rounded-[24px] [&>img]:transition-transform [&>img]:duration-500 group-hover:[&>img]:scale-[1.04] motion-reduce:[&>img]:transition-none" />
      <h3 className="mt-4 text-[17px] font-medium leading-snug">{c.title}</h3>
      <p className="mt-1 text-[14px] text-[#5F6368]">{plural(c.lessons, "aula", "aulas")}</p>
    </Link>
  );
}

/** Botões de tema: só aparecem os temas que têm curso. */
export function ThemeFilter({ courses, value, onChange }: { courses: Pick<SchoolCourse, "category">[]; value: string | null; onChange: (t: string | null) => void }) {
  const themes = [...new Set(courses.map((c) => c.category).filter((c): c is string => !!c))];
  if (themes.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tema">
      {[null, ...themes].map((t) => (
        <button key={t ?? "todos"} onClick={() => onChange(t)} aria-pressed={value === t} className={`h-9 rounded-full px-4 text-[14px] font-medium transition-colors ${value === t ? "bg-[#1F1F1F] text-white" : "bg-[#F0F4F9] hover:bg-[#E1E8F0]"}`}>
          {t ?? "Todos"}
        </button>
      ))}
    </div>
  );
}
