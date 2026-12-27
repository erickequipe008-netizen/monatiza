"use client";

import { useState } from "react";
import Link from "next/link";
import Cover from "@/components/escola/Cover";
import { brl, plural, SCHOOL_THEMES, THEME_COLORS, type SchoolCourse } from "@/lib/school";

const HEIGHTS = ["100%", "82%", "91%", "74%"];

/** Prateleira de temas (abertura da página) e os cursos de cada um. */
export default function Catalog({ courses, intro }: { courses: SchoolCourse[]; intro: React.ReactNode }) {
  const [theme, setTheme] = useState<string | null>(null);
  const shown = theme ? courses.filter((c) => c.category === theme) : courses;
  const has = (t: string) => courses.some((c) => c.category === t);

  function pick(t: string) {
    setTheme(t);
    document.getElementById("cursos")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  return (
    <>
      <section className="overflow-hidden bg-[#143D33] text-white">
        <div className="mx-auto grid max-w-[1200px] gap-x-12 px-5 md:grid-cols-[1.1fr_1fr] md:px-8">
          <div className="pb-12 pt-14 md:py-24">{intro}</div>
          {/* lombadas: cada tema é um livro na prateleira */}
          <div className="flex h-[250px] items-end gap-2 self-end md:h-[440px] md:gap-3">
            {SCHOOL_THEMES.map((t, i) => {
              const { bg, fg } = THEME_COLORS[t];
              const spine = (
                <span className="text-[17px] font-bold leading-none tracking-[-0.01em] [writing-mode:vertical-rl] md:text-[27px]">{t}</span>
              );
              const cls = "flex min-w-0 flex-1 items-start justify-center rounded-t-[5px] pt-5 md:pt-7";
              return has(t) ? (
                <button
                  key={t}
                  onClick={() => pick(t)}
                  className={`${cls} origin-bottom transition-transform duration-200 hover:-translate-y-0 hover:scale-y-[1.03] focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[#143D33] motion-reduce:transition-none`}
                  style={{ background: bg, color: fg, height: HEIGHTS[i] }}
                >
                  {spine}
                </button>
              ) : (
                <div key={t} className={cls} style={{ background: bg, color: fg, height: HEIGHTS[i] }}>
                  {spine}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {courses.length > 0 && (
        <section id="cursos" className="scroll-mt-[130px] bg-white">
          <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <h2 className="text-[30px] font-bold tracking-[-0.025em] md:text-[40px]">Cursos</h2>
              <ThemeFilter courses={courses} value={theme} onChange={setTheme} />
            </div>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6">
              {shown.map((c) => (
                <li key={c.id}>
                  <Link href={`/escola/${c.slug}`} className="group block">
                    <Cover c={c} />
                    <h3 className="mt-3 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{c.title}</h3>
                    <p className="mt-1 text-[14px] text-[#5E6B66]">
                      {c.in_plan ? plural(c.lessons, "aula", "aulas") : c.price_cents ? brl(c.price_cents) : ""}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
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
          className={`h-10 rounded-full px-4 text-[14px] font-medium transition-colors ${
            value === t ? "bg-[#143D33] text-white" : "bg-[#EDF2F0] text-[#14211D] hover:bg-[#DDE6E2]"
          }`}
        >
          {t ?? "Todos"}
        </button>
      ))}
    </div>
  );
}
