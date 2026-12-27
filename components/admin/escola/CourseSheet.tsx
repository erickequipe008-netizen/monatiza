"use client";

import { useState } from "react";
import type { CourseRow } from "@/lib/coursesClient";
import { LEVELS } from "@/lib/lmsCore";
import { box, Btn, card, Check, Label } from "./ui";

export type CourseFull = CourseRow & {
  presentation?: string | null;
  objective?: string | null;
  target_audience?: string | null;
  level?: string | null;
  workload_minutes?: number | null;
  instructor_id?: number | null;
  skills?: string[] | null;
  prerequisites?: string | null;
  sequential?: boolean;
  certificate_enabled?: boolean;
  certificate_issuer?: string | null;
};

/** Ficha do curso. Campo vazio fica pendente e não aparece para o aluno. */
export default function CourseSheet({ course, instructors, save }: { course: CourseFull; instructors: { id: number; name: string }[]; save: (v: object) => Promise<boolean> }) {
  const [f, setF] = useState({
    title: course.title,
    description: course.description || "",
    presentation: course.presentation || "",
    objective: course.objective || "",
    target_audience: course.target_audience || "",
    prerequisites: course.prerequisites || "",
    skills: (course.skills || []).join("\n"),
    level: course.level || "",
    hours: course.workload_minutes ? String(course.workload_minutes / 60).replace(".", ",") : "",
    instructor_id: String(course.instructor_id || ""),
    sequential: !!course.sequential,
    certificate_enabled: !!course.certificate_enabled,
    certificate_issuer: course.certificate_issuer || "",
  });
  const [state, setState] = useState<"" | "busy" | "ok">("");
  const set = (p: Partial<typeof f>) => {
    setF({ ...f, ...p });
    setState("");
  };
  const area = (k: "presentation" | "objective" | "target_audience" | "prerequisites" | "description" | "skills", t: string, rows = 3) => (
    <Label t={t}><textarea rows={rows} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} className={box} /></Label>
  );

  return (
    <form
      className={`${card} space-y-4`}
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const { hours, skills, ...rest } = f;
        const h = Number(hours.replace(",", "."));
        const ok = await save({ ...rest, skills: skills.split("\n"), workload_minutes: hours.trim() ? Math.round(h * 60) : null });
        setState(ok ? "ok" : "");
      }}
    >
      <Label t="Nome do curso"><input value={f.title} maxLength={160} required onChange={(e) => set({ title: e.target.value })} className={box} /></Label>
      {area("description", "Descrição curta", 2)}
      {area("presentation", "Apresentação", 5)}
      <div className="grid gap-4 sm:grid-cols-2">
        {area("objective", "Objetivo de aprendizagem")}
        {area("target_audience", "Público-alvo")}
        {area("skills", "Competências (uma por linha)")}
        {area("prerequisites", "Pré-requisitos")}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Label t="Nível">
          <select value={f.level} onChange={(e) => set({ level: e.target.value })} className={box}>
            <option value="">Não definido</option>
            {Object.entries(LEVELS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </Label>
        <Label t="Carga horária (horas)"><input value={f.hours} inputMode="decimal" onChange={(e) => set({ hours: e.target.value })} className={box} /></Label>
        <Label t="Instrutor">
          <select value={f.instructor_id} onChange={(e) => set({ instructor_id: e.target.value })} className={box}>
            <option value="">Não definido</option>
            {instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </Label>
      </div>
      <div className="space-y-2 border-t border-gray-100 pt-4">
        <Check t="Liberar os módulos em ordem" on={f.sequential} set={(v) => set({ sequential: v })} />
        <Check t="Emitir certificado ao concluir" on={f.certificate_enabled} set={(v) => set({ certificate_enabled: v })} />
        {f.certificate_enabled && <Label t="Responsável pela emissão" className="max-w-sm pt-1"><input value={f.certificate_issuer} required onChange={(e) => set({ certificate_issuer: e.target.value })} className={box} /></Label>}
      </div>
      <div className="flex justify-end"><Btn busy={state === "busy"}>{state === "ok" ? "Salvo" : "Salvar ficha"}</Btn></div>
    </form>
  );
}
