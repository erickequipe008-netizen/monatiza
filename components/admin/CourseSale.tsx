"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { CourseRow } from "@/lib/coursesClient";

type Values = { audience: string; category: string; in_plan: boolean; is_free: boolean; price_cents: number | null };

const box = "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px] outline-none focus:border-black";

/** Venda do curso na Escola de Negócios: para quem é, tema, plano e preço avulso. */
export default function CourseSale({ course, categories, save }: { course: CourseRow; categories: string[]; save: (v: Values) => Promise<boolean> }) {
  const [audience, setAudience] = useState<string>(course.audience || "colunistas");
  const [category, setCategory] = useState(course.category || "");
  const [inPlan, setInPlan] = useState(course.in_plan !== false);
  const [free, setFree] = useState(course.is_free === true);
  const [price, setPrice] = useState(course.price_cents ? (course.price_cents / 100).toFixed(2).replace(".", ",") : "");
  const [state, setState] = useState<"" | "busy" | "ok" | "price">("");
  const school = audience !== "colunistas";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const raw = price.trim().replace(/[R$\s]/g, "");
    // "1.234,50" e "49.90" são os dois jeitos comuns de digitar
    const n = raw ? Number(raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw) : null;
    if (n !== null && !Number.isFinite(n)) return setState("price");
    setState("busy");
    const ok = await save({ audience, category, in_plan: inPlan, is_free: free, price_cents: n === null ? null : Math.round(n * 100) });
    setState(ok ? "ok" : "");
  }

  return (
    <form onSubmit={submit} onChange={() => setState("")} className="rounded-2xl border border-gray-100 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-[12px] font-semibold text-gray-500">
          Para quem
          <select value={audience} onChange={(e) => setAudience(e.target.value)} className={`${box} mt-1 text-black`}>
            <option value="colunistas">Colunistas</option>
            <option value="alunos">Alunos da Escola</option>
            <option value="todos">Todos</option>
          </select>
        </label>
        {school && (
          <>
            <label className="text-[12px] font-semibold text-gray-500">
              Categoria
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${box} mt-1 text-black`}>
                <option value="">Sem categoria</option>
                {categories.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="text-[12px] font-semibold text-gray-500">
              Preço avulso (R$)
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className={`${box} mt-1 text-black`} />
            </label>
          </>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {school ? (
          <span className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-gray-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={inPlan} onChange={(e) => setInPlan(e.target.checked)} /> Incluído nos planos da Escola
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} /> Gratuito para quem tem conta
            </label>
          </span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          {state === "price" && <span className="text-[12px] text-red-600">Preço inválido</span>}
          <button
            disabled={state === "busy"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-4 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-50"
          >
            {state === "busy" && <Loader2 size={14} className="animate-spin" />}
            {state === "ok" ? "Salvo" : "Salvar"}
          </button>
        </div>
      </div>
    </form>
  );
}
