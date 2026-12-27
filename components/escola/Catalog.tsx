"use client";

import { useState } from "react";
import Link from "next/link";
import Cover from "@/components/escola/Cover";
import ThemeArt from "@/components/escola/ThemeArt";
import { brl, plural, SCHOOL_THEMES, THEME_COLORS, type SchoolCourse } from "@/lib/school";

/** Desenho escolhido para a abertura de cada tema. */
const SEEDS = [4, 11, 7, 3];

/** Temas e catálogo da página de vendas. */
export default function Catalog({ courses }: { courses: SchoolCourse[] }) {
  const [theme, setTheme] = useState<string | null>(null);
  const shown = theme ? courses.filter((c) => c.category === theme) : courses;

  function pick(t: string) {
    setTheme(t);
    document.getElementById("cursos")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-4 md:mt-5 md:grid-cols-4 md:gap-5">
        {SCHOOL_THEMES.map((t, i) => {
          const { bg, fg } = THEME_COLORS[t];
          const cls = "flex aspect-[4/5] flex-col overflow-hidden rounded-[28px] text-left md:aspect-square";
          const inside = (
            <>
              <span className="esc-display p-5 text-[21px] md:p-6 md:text-[27px]">{t}</span>
              <ThemeArt theme={t} seed={SEEDS[i]} className="min-h-0 w-full flex-1" />
            </>
          );
          return courses.some((c) => c.category === t) ? (
            <button key={t} onClick={() => pick(t)} style={{ background: bg, color: fg }} className={`${cls} transition-transform duration-200 hover:-translate-y-1 motion-reduce:transition-none`}>
              {inside}
            </button>
          ) : (
            <div key={t} style={{ background: bg, color: fg }} className={cls}>{inside}</div>
          );
        })}
      </div>

      {courses.length > 0 && (
        <section id="cursos" className="mt-4 scroll-mt-[140px] rounded-[28px] bg-white p-6 md:mt-5 md:p-12">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <h2 className="text-[38px] md:text-[56px]">Cursos</h2>
            <ThemeFilter courses={courses} value={theme} onChange={setTheme} />
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {shown.map((c) => (
              <li key={c.id}>
                <Link href={`/escola/${c.slug}`} className="group block">
                  <Cover c={c} />
                  <h3 className="mt-3 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{c.title}</h3>
                  <p className="mt-1 text-[14px] text-[#66666E]">
                    {c.in_plan ? plural(c.lessons, "aula", "aulas") : c.price_cents ? brl(c.price_cents) : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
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
          className={`h-10 rounded-xl px-4 text-[14px] font-medium transition-colors ${value === t ? "bg-black text-white" : "bg-[#F4F4F6] hover:bg-[#E4E4E9]"}`}
        >
          {t ?? "Todos"}
        </button>
      ))}
    </div>
  );
}
