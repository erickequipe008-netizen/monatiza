import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { gradeQuiz, type Question } from "@/lib/lmsCore";
import { moduleLocked, refreshCompletion, viewerOf } from "@/lib/lms";

export const runtime = "nodejs";

const no = (error: string, status: number) => NextResponse.json({ error }, { status });

async function open(req: Request, id: number) {
  const { data: q } = await supabaseAdmin.from("course_quizzes").select("*").eq("id", id).maybeSingle();
  if (!q) return no("Avaliação não encontrada", 404);
  const v = await viewerOf(req, q.course_id);
  if ("error" in v) return no(v.error, v.status);
  if (q.published === false && !v.preview) return no("Avaliação não encontrada", 404);
  if (!v.unlocked) return no("Este curso não está liberado na sua conta.", 403);
  if (await moduleLocked(v, q.module_id)) return no(q.module_id ? "Conclua o módulo anterior primeiro." : "Conclua os módulos antes da avaliação final.", 403);
  const { data: qs } = await supabaseAdmin.from("quiz_questions").select("*").eq("quiz_id", id).order("position").order("id");
  return { q, v, questions: (qs || []) as Question[] };
}

// Perguntas, sem a resposta certa.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await open(req, Number((await ctx.params).id));
  if (r instanceof NextResponse) return r;
  return NextResponse.json({ questions: r.questions.map(({ id, kind, prompt, options }) => ({ id, kind, prompt, options })) });
}

// Entrega: corrige na hora, ou deixa aguardando se houver pergunta discursiva.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await open(req, Number((await ctx.params).id));
  if (r instanceof NextResponse) return r;
  const { q, v, questions } = r;
  if (!questions.length) return no("Esta avaliação ainda não tem perguntas.", 409);
  const { answers } = (await req.json().catch(() => ({}))) as { answers?: Record<string, unknown> };
  const g = gradeQuiz(questions, answers || {}, q.min_score);
  if (v.preview) return NextResponse.json({ attempt: { number: 0, score: g.score, passed: g.passed, status: g.status, answers: g.records, feedback: null } });

  const { data: before } = await supabaseAdmin.from("quiz_attempts").select("number, passed, status").eq("quiz_id", q.id).eq("user_id", v.userId).order("number", { ascending: false });
  const old = before || [];
  if (old.some((a) => a.passed)) return no("Você já foi aprovado nesta avaliação.", 409);
  if (old.some((a) => a.status === "aguardando")) return no("Sua última entrega ainda está em correção.", 409);
  if (q.max_attempts && old.length >= q.max_attempts) return no("Você usou todas as tentativas.", 409);
  const attempt = { quiz_id: q.id, user_id: v.userId, number: (old[0]?.number || 0) + 1, answers: g.records, score: g.score, passed: g.passed, status: g.status };
  const { error } = await supabaseAdmin.from("quiz_attempts").insert(attempt);
  if (error) return no("Não foi possível entregar. Tente de novo.", 500);
  const progress = await refreshCompletion(v.userId, v.course);
  return NextResponse.json({ attempt: { ...attempt, feedback: null, created_at: new Date().toISOString() }, progress });
}
