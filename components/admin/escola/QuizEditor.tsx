"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Module, Question, QuestionKind, Quiz } from "@/lib/lmsCore";
import { box, Btn, card, Check, Err, escolaApi, Label, quietBtn } from "./ui";

export type QuizFull = Quiz & { questions: Question[] };
type Draft = { kind: QuestionKind; prompt: string; options: string[]; correct: number | null; feedback: string };
const KINDS: Record<QuestionKind, string> = { multipla: "Múltipla escolha", vf: "Verdadeiro ou falso", discursiva: "Resposta escrita" };
const blank = (): Draft => ({ kind: "multipla", prompt: "", options: ["", ""], correct: null, feedback: "" });

/** Avaliações do curso: por módulo ou final. */
export default function Quizzes({ courseId, quizzes, modules, reload }: { courseId: number; quizzes: QuizFull[]; modules: Module[]; reload: () => Promise<void> }) {
  const [open, setOpen] = useState<QuizFull | "nova" | null>(null);
  const [err, setErr] = useState("");
  if (open) return <Form courseId={courseId} quiz={open === "nova" ? null : open} modules={modules} onClose={async (saved) => { if (saved) await reload(); setOpen(null); }} />;
  return (
    <div className="space-y-3">
      <Err>{err}</Err>
      {quizzes.length > 0 && (
        <ul className={`${card} divide-y divide-gray-100 !py-1`}>
          {quizzes.map((q) => (
            <li key={q.id} className="flex items-center gap-3 py-3">
              <button onClick={() => setOpen(q)} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-[14px] font-semibold text-black hover:underline">{q.title}</span>
                <span className="text-[12px] text-gray-400">
                  {q.module_id ? modules.find((m) => m.id === q.module_id)?.title : "Avaliação final"}, {q.questions.length} {q.questions.length === 1 ? "pergunta" : "perguntas"}, nota mínima {q.min_score}
                  {q.published === false ? ", fora do ar" : ""}
                </span>
              </button>
              <button
                aria-label={`Excluir ${q.title}`}
                className="p-1 text-gray-300 hover:text-red-600"
                onClick={async () => {
                  if (!confirm(`Excluir a avaliação "${q.title}"?`)) return;
                  const { ok, json } = await escolaApi({ action: "avaliacao-excluir", id: q.id });
                  setErr(ok ? (json.kept ? "Essa avaliação já tem notas de alunos: saiu do ar, mas o histórico foi mantido." : "") : json.error || "Não foi possível excluir.");
                  await reload();
                }}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button onClick={() => setOpen("nova")} className={quietBtn}><Plus size={14} /> Nova avaliação</button>
    </div>
  );
}

function Form({ courseId, quiz, modules, onClose }: { courseId: number; quiz: QuizFull | null; modules: Module[]; onClose: (saved: boolean) => void }) {
  const [f, setF] = useState({
    title: quiz?.title || "",
    module_id: String(quiz?.module_id || ""),
    min_score: String(quiz?.min_score ?? 70),
    max_attempts: quiz?.max_attempts ? String(quiz.max_attempts) : "",
    required: quiz?.required !== false,
    published: quiz?.published !== false,
  });
  const [qs, setQs] = useState<Draft[]>(quiz?.questions.map(({ kind, prompt, options, correct, feedback }) => ({ kind, prompt, options, correct, feedback: feedback || "" })) ?? [blank()]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const patch = (i: number, p: Partial<Draft>) => setQs(qs.map((q, k) => (k === i ? { ...q, ...p } : q)));

  return (
    <form
      className={`${card} space-y-4`}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { ok, json } = await escolaApi({ action: "avaliacao-salvar", id: quiz?.id, course_id: courseId, ...f, questions: qs });
        setBusy(false);
        if (ok) onClose(true);
        else setErr(json.error || "Não foi possível salvar.");
      }}
    >
      <Label t="Nome da avaliação"><input required value={f.title} maxLength={160} onChange={(e) => setF({ ...f, title: e.target.value })} className={box} /></Label>
      <div className="grid gap-4 sm:grid-cols-3">
        <Label t="Onde fica">
          <select value={f.module_id} onChange={(e) => setF({ ...f, module_id: e.target.value })} className={box}>
            <option value="">Avaliação final</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </Label>
        <Label t="Nota mínima (0 a 100)"><input inputMode="numeric" value={f.min_score} onChange={(e) => setF({ ...f, min_score: e.target.value })} className={box} /></Label>
        <Label t="Tentativas (vazio = sem limite)"><input inputMode="numeric" value={f.max_attempts} onChange={(e) => setF({ ...f, max_attempts: e.target.value })} className={box} /></Label>
      </div>
      <Check t="Obrigatória para concluir" on={f.required} set={(v) => setF({ ...f, required: v })} />
      <Check t="Visível para os alunos" on={f.published} set={(v) => setF({ ...f, published: v })} />

      {qs.map((q, i) => (
        <fieldset key={i} className="space-y-3 rounded-xl bg-gray-50 p-4">
          <div className="flex items-center gap-2">
            <legend className="flex-1 text-[13px] font-bold text-black">Pergunta {i + 1}</legend>
            <select aria-label="Tipo da pergunta" value={q.kind} onChange={(e) => patch(i, { kind: e.target.value as QuestionKind, correct: null })} className={`${box} !w-auto`}>
              {Object.entries(KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
            <button type="button" aria-label="Excluir pergunta" onClick={() => setQs(qs.filter((_, k) => k !== i))} className="p-1 text-gray-300 hover:text-red-600"><Trash2 size={15} /></button>
          </div>
          <textarea rows={2} placeholder="Enunciado" aria-label="Enunciado" value={q.prompt} onChange={(e) => patch(i, { prompt: e.target.value })} className={box} />
          {q.kind !== "discursiva" &&
            (q.kind === "vf" ? ["Verdadeiro", "Falso"] : q.options).map((o, k) => (
              <div key={k} className="flex items-center gap-2 text-[13px]">
                <input type="radio" name={`certa-${i}`} aria-label={`Resposta ${k + 1} é a certa`} checked={q.correct === k} onChange={() => patch(i, { correct: k })} />
                {q.kind === "vf" ? o : <input aria-label={`Resposta ${k + 1}`} value={o} onChange={(e) => patch(i, { options: q.options.map((x, n) => (n === k ? e.target.value : x)) })} className={box} />}
                {q.kind === "multipla" && q.options.length > 2 && (
                  <button type="button" aria-label={`Tirar resposta ${k + 1}`} onClick={() => patch(i, { options: q.options.filter((_, n) => n !== k), correct: null })} className="p-1 text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>
                )}
              </div>
            ))}
          {q.kind === "multipla" && q.options.length < 8 && <button type="button" onClick={() => patch(i, { options: [...q.options, ""] })} className="text-[12.5px] font-semibold text-gray-600 underline underline-offset-2">Adicionar resposta</button>}
          <input placeholder="Comentário mostrado depois da resposta" aria-label="Comentário" value={q.feedback} onChange={(e) => patch(i, { feedback: e.target.value })} className={box} />
        </fieldset>
      ))}
      <Err>{err}</Err>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setQs([...qs, blank()])} className={quietBtn}><Plus size={14} /> Pergunta</button>
        <div className="flex gap-2">
          <button type="button" onClick={() => onClose(false)} className={quietBtn}>Voltar</button>
          <Btn busy={busy}>Salvar avaliação</Btn>
        </div>
      </div>
    </form>
  );
}
