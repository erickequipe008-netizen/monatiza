"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { CourseGrid } from "@/components/escola/StudentCard";
import { useStudent } from "@/components/escola/StudentShell";

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function ExplorarPage() {
  const { courses } = useStudent();
  // a página inicial abre já na área escolhida: ?categoria=
  const [cat, setCat] = useState(() => {
    const v = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("categoria");
    return courses.some((c) => c.category === v) ? v! : "";
  });
  const [q, setQ] = useState("");
  const term = plain(q.trim());
  const cats = [...new Set(courses.map((c) => c.category).filter((c): c is string => !!c))];
  const shown = courses.filter((c) => (!cat || c.category === cat) && (!term || plain(`${c.title} ${c.description || ""}`).includes(term)));
  return (
    <div className="max-w-[1120px]">
      <h1 className="text-[24px]">Explorar cursos</h1>
      <div className="mb-6 mt-4 flex flex-wrap gap-3">
        <label className="flex h-11 w-full items-center gap-2.5 rounded-md border border-[#C9CCD0] px-3 focus-within:border-[#0F0F0F] sm:w-[320px]">
          <Search size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar curso" aria-label="Buscar curso" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
        {cats.length > 1 && (
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria" className="h-11 rounded-md border border-[#C9CCD0] bg-white px-3 text-[15px]">
            <option value="">Todas as categorias</option>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </div>
      {shown.length ? <CourseGrid list={shown} /> : <p className="text-[16px] text-[#5B6065]">{courses.length ? "Nenhum curso encontrado. Tente outra palavra ou categoria." : "Os primeiros cursos ainda não foram publicados."}</p>}
    </div>
  );
}
