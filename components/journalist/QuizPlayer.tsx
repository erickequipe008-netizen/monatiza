"use client";

import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import type { AnswerRecord, Progress, Question } from "@/lib/lmsCore";

export type AttemptView = { number: number; score: number | null; passed: boolean | null; status: string; feedback: string | null; answers: AnswerRecord[] };
export type QuizView = { id: number; module_id: number | null; title: string; min_score: number; max_attempts: number | null; required: boolean; attempts: AttemptView[] };
type Fetcher = (url: string, body?: unknown) => Promise<{ ok: boolean; json: Record<string, unknown> & { error?: string } }>;

/** Avaliação: responder, ver a nota e tentar de novo. */
export default function QuizPlayer({ quiz, authed, onDone }: { quiz: QuizView; authed: Fetcher; onDone: (a: AttemptView, p?: Progress) => void }) {
  const [qs, setQs] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const last = quiz.attempts.at(-1);
  const waiting = last?.status === "aguardando";
  const left = quiz.max_attempts ? quiz.max_attempts - quiz.attempts.length : Infinity;
  const canTry = !waiting && !quiz.attempts.some((a) => a.passed) && left > 0;

  async function start() {
    setBusy(true);
    setErr("");
    const { ok, json } = await authed(`/api/cursos/avaliacao/${quiz.id}`);
    setBusy(false);
    if (!ok) return setErr(json.error || "Não foi possível abrir a avaliação.");
    setAnswers({});
    setQs(json.questions as Question[]);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (qs!.some((q) => !(answers[q.id] ?? "").trim())) return setErr("Responda todas as perguntas antes de entregar.");
    setBusy(true);
    setErr("");
    const { ok, json } = await authed(`/api/cursos/avaliacao/${quiz.id}`, { answers });
    setBusy(false);
    if (!ok) return setErr(json.error || "Não foi possível entregar.");
    setQs(null);
    onDone(json.attempt as AttemptView, json.progress as Progress | undefined);
  }

  const white = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-black hover:bg-white/85 disabled:opacity-60";
  return (
    <div className="mx-auto max-w-[680px] px-5 py-8 md:py-12">
      <h2 className="text-[26px] font-bold leading-tight md:text-[32px]">{quiz.title}</h2>
      {qs ? (
        <form onSubmit={send} className="mt-7 space-y-8">
          {qs.map((q, i) => (
            <fieldset key={q.id}>
              <legend className="text-[17px] font-medium leading-snug">{i + 1}. {q.prompt}</legend>
              {q.kind === "discursiva" ? (
                <textarea rows={5} aria-label={`Resposta ${i + 1}`} value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} className="mt-3 w-full rounded-xl border border-white/20 bg-white/5 p-3.5 text-[16px] text-white outline-none focus:border-white" />
              ) : (
                <div className="mt-3 space-y-2">
                  {(q.kind === "vf" ? ["Verdadeiro", "Falso"] : q.options).map((o, k) => (
                    <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[16px] ${answers[q.id] === String(k) ? "border-white bg-white/10" : "border-white/15 hover:border-white/40"}`}>
                      <input type="radio" name={`q${q.id}`} checked={answers[q.id] === String(k)} onChange={() => setAnswers({ ...answers, [q.id]: String(k) })} className="accent-white" /> {o}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          ))}
          {err && <p role="alert" className="text-[15px] text-red-300">{err}</p>}
          <button disabled={busy} className={white}>{busy && <Loader2 size={16} className="animate-spin" />} Entregar respostas</button>
        </form>
      ) : (
        <>
          <p className="mt-3 text-[16px] text-white/70">
            Nota mínima {quiz.min_score}. {quiz.max_attempts ? `${Math.max(0, left)} de ${quiz.max_attempts} tentativas disponíveis.` : "Você pode tentar quantas vezes quiser."}
          </p>
          {last && (
            <div className="mt-6 rounded-2xl bg-white/[0.07] p-6">
              <p className="text-[20px] font-semibold">{waiting ? "Entregue. Aguardando correção." : last.passed ? `Aprovado com nota ${last.score}` : `Nota ${last.score}. Ainda não foi desta vez.`}</p>
              {last.feedback && <p className="mt-2 whitespace-pre-line text-[15px] text-white/80">{last.feedback}</p>}
              {!waiting && (
                <ul className="mt-5 space-y-4 text-[15px]">
                  {last.answers.map((a, i) => (
                    <li key={i} className="flex gap-3">
                      {a.right ? <Check size={18} className="mt-0.5 shrink-0 text-emerald-300" aria-label="Certa" /> : <X size={18} className="mt-0.5 shrink-0 text-red-300" aria-label="Errada" />}
                      <span><span className="block">{a.prompt}</span><span className="block text-white/60">{a.answer || "Sem resposta"}</span>{a.feedback && <span className="mt-1 block text-white/80">{a.feedback}</span>}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {err && <p role="alert" className="mt-5 text-[15px] text-red-300">{err}</p>}
          {canTry && <button onClick={start} disabled={busy} className={`${white} mt-7`}>{busy && <Loader2 size={16} className="animate-spin" />} {last ? "Tentar de novo" : "Começar"}</button>}
        </>
      )}
    </div>
  );
}
