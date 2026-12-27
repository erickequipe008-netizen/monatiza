// Regras da árvore educacional, sem banco nem tela (testadas em tests/lms.test.mjs).

export const LEVELS = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" } as const;
export type Level = keyof typeof LEVELS;
export const STATUSES = { rascunho: "Rascunho", revisao: "Em revisão", publicado: "Publicado", arquivado: "Arquivado" } as const;
export type Status = keyof typeof STATUSES;

export type Material = { id: number; module_id: number | null; lesson_id: number | null; title: string; kind: string; file_size: number | null };
export type Lesson = {
  id: number;
  module_id: number;
  title: string;
  kind: string;
  description?: string | null;
  objective?: string | null;
  body?: string | null;
  summary?: string | null;
  duration_minutes?: number | null;
  required?: boolean;
  published?: boolean;
  file_size?: number | null;
};
export type Module = { id: number; title: string; description?: string | null; objective?: string | null; published?: boolean; lessons: Lesson[] };
export type Quiz = { id: number; module_id: number | null; title: string; min_score: number; max_attempts: number | null; required: boolean; published?: boolean };
export type QuestionKind = "multipla" | "vf" | "discursiva";
export type Question = { id: number; kind: QuestionKind; prompt: string; options: string[]; correct: number | null; feedback?: string | null };

export type Progress = {
  pct: number;
  required: number;
  done: number;
  complete: boolean;
  nextLesson: number | null;
  modules: Record<number, { done: number; required: number; complete: boolean; locked: boolean }>;
};

const live = (x: { published?: boolean }) => x.published !== false;

/**
 * Progresso do curso. O percentual conta só aulas obrigatórias publicadas;
 * a conclusão pede também as avaliações obrigatórias. Se o curso não tiver
 * nenhuma aula obrigatória, todas contam.
 */
export function progressOf(modules: Module[], quizzes: Quiz[], done: Set<number>, passed: Set<number>, sequential = false): Progress {
  const mods = modules.filter(live).map((m) => ({ ...m, lessons: m.lessons.filter(live) }));
  const all = mods.flatMap((m) => m.lessons);
  const none = all.every((l) => l.required === false);
  const counts = (l: Lesson) => none || l.required !== false;
  const must = quizzes.filter((q) => live(q) && q.required);
  const out: Progress["modules"] = {};
  let blocked = false;
  let next: number | null = null;
  for (const m of mods) {
    const req = m.lessons.filter(counts);
    const n = req.filter((l) => done.has(l.id)).length;
    const complete = n === req.length && must.filter((q) => q.module_id === m.id).every((q) => passed.has(q.id));
    out[m.id] = { done: n, required: req.length, complete, locked: sequential && blocked };
    if (next === null && !(sequential && blocked)) next = req.find((l) => !done.has(l.id))?.id ?? null;
    if (!complete) blocked = true;
  }
  const required = all.filter(counts).length;
  const n = all.filter((l) => counts(l) && done.has(l.id)).length;
  return {
    pct: required ? Math.floor((n / required) * 100) : 0,
    required,
    done: n,
    complete: required > 0 && n === required && must.every((q) => passed.has(q.id)),
    nextLesson: next,
    modules: out,
  };
}

export type AnswerRecord = { prompt: string; kind: QuestionKind; answer: string; right: boolean | null; feedback: string | null };

/** Corrige a avaliação. Com pergunta discursiva, a nota espera o responsável. */
export function gradeQuiz(questions: Question[], answers: Record<string, unknown>, minScore: number) {
  const records: AnswerRecord[] = questions.map((q) => {
    const a = answers[String(q.id)];
    if (q.kind === "discursiva") return { prompt: q.prompt, kind: q.kind, answer: String(a ?? "").slice(0, 5000), right: null, feedback: q.feedback ?? null };
    const i = a === undefined || a === null || a === "" ? -1 : Number(a);
    const opts = q.kind === "vf" ? ["Verdadeiro", "Falso"] : q.options;
    return { prompt: q.prompt, kind: q.kind, answer: opts[i] ?? "", right: i >= 0 && i === q.correct, feedback: q.feedback ?? null };
  });
  if (records.some((r) => r.right === null)) return { status: "aguardando" as const, score: null, passed: null, records };
  const score = records.length ? Math.round((records.filter((r) => r.right).length / records.length) * 100) : 0;
  return { status: "corrigida" as const, score, passed: score >= minScore, records };
}

export const hours = (min?: number | null) => {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
};
