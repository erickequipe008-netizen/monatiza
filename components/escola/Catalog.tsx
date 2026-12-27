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
    <section id="cursos" className="scroll-mt-[140px] py-16 md:py-28">
          <div>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <h2 className="text-[36px] md:text-[56px]">Conheça os cursos</h2>
            <ThemeFilter courses={courses} value={theme} onChange={setTheme} />
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {shown.map((c) => (
              <li key={c.id}>
                <Link href={`/escola/${c.slug}`} className="group block">
                  <Cover c={c} />
                  <h3 className="mt-3 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{c.title}</h3>
                  <p className="mt-1 text-[14px] text-[#66666E]">
                    {plural(c.lessons, "aula", "aulas")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          </div>
        </section>
  );
}

/** Botões de tema: só aparecem os temas que têm curso. */
export function ThemeFilter({
  courses,
  value,
  onChange,
}: {
  courses: Pick<SchoolCourse, "category">[];
  value: string | null;
  onChange: (t: string | null) => void;
}) {
  const themes = [...new Set(courses.map((c) => c.category).filter((c): c is string => !!c))];
  if (themes.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tema">
      {[null, ...themes].map((t) => (
        <button
          key={t ?? "todos"}
          onClick={() => onChange(t)}
          aria-pressed={value === t}
          className={`h-9 rounded-lg px-3.5 text-[13.5px] font-medium transition-colors ${value === t ? "bg-black text-white" : "bg-[#F4F4F6] hover:bg-[#E4E4E9]"}`}
        >
          {t ?? "Todos"}
        </button>
      ))}
    </div>
  );
}
