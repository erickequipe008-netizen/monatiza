import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audienceOf, courseInfo, toPublic } from "@/lib/schoolServer";
import { doneOf, progressFor, touchEnrollment, treeOf, viewerOf, visible } from "@/lib/lms";

export const runtime = "nodejs";

// Árvore do curso para o aluno: módulos, aulas, materiais, avaliações e progresso (sem links).
// Quem não tem acesso vê as aulas do primeiro módulo; dos outros, só o nome.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  const v = await viewerOf(req, id);
  if ("error" in v) return NextResponse.json({ error: v.error }, { status: v.status });
  const { course: c, unlocked } = v;

  const [tree, done, attempts, enroll, end, cert, prog, info] = await Promise.all([
    treeOf(id).then((t) => (v.preview ? t : visible(t))),
    doneOf(v.userId),
    supabaseAdmin.from("quiz_attempts").select("quiz_id, number, score, passed, status, feedback, answers, created_at").eq("user_id", v.userId).order("number"),
    supabaseAdmin.from("course_enrollments").select("last_lesson_id").eq("user_id", v.userId).eq("course_id", id).maybeSingle(),
    supabaseAdmin.from("course_completions").select("completed_at").eq("user_id", v.userId).eq("course_id", id).maybeSingle(),
    supabaseAdmin.from("course_certificates").select("code").eq("user_id", v.userId).eq("course_id", id).maybeSingle(),
    supabaseAdmin.from("lesson_progress").select("lesson_id").limit(1),
    courseInfo(c),
  ]);
  if (unlocked && !v.preview) await touchEnrollment(v.userId, id);

  const progress = progressFor(c, tree, done);
  const modules = tree.modules.map((m) => ({
    id: m.id,
    course_id: id,
    title: m.title,
    description: m.description ?? null,
    objective: m.objective ?? null,
    lessons: m.lessons.map((l) => ({
      id: l.id,
      module_id: m.id,
      title: l.title,
      kind: l.kind,
      file_size: l.file_size ?? null,
      duration_minutes: l.duration_minutes ?? null,
      required: l.required !== false,
      // o conteúdo da aula só vai para quem tem acesso
      ...(unlocked ? { description: l.description ?? null, objective: l.objective ?? null, body: l.body ?? null, summary: l.summary ?? null } : {}),
    })),
  }));
  // curso de um arquivo só: vira um curso de uma aula (id negativo = arquivo do próprio curso)
  if (!modules.length && (c.file_path || c.youtube_id))
    modules.push({
      id: -id,
      course_id: id,
      title: c.title as string,
      description: null,
      objective: null,
      lessons: [{ id: -id, module_id: -id, title: c.title as string, kind: c.kind as string, file_size: (c.file_size as number) ?? null, duration_minutes: null, required: true }],
    });

  const lessons = modules.reduce((n, m) => n + m.lessons.length, 0);
  // curso da Escola sem acesso: resumo e aulas dos outros módulos não saem do servidor
  const teaser = !unlocked && audienceOf(c) !== "colunistas";
  const shown = teaser ? modules.map((m, i) => (i ? { ...m, description: null, objective: null, lessons: [], hidden: true } : m)) : modules;

  const mine = (attempts.data || []) as { quiz_id: number }[];
  return NextResponse.json({
    course: { ...toPublic(c, lessons), audience: audienceOf(c), sequential: c.sequential === true, certificate: c.certificate_enabled === true },
    info: { ...info, materials: tree.materials.length },
    modules: shown,
    materials: unlocked ? tree.materials.map(({ id, module_id, lesson_id, title, kind, file_size }) => ({ id, module_id, lesson_id, title, kind, file_size })) : [],
    quizzes: (teaser ? [] : tree.quizzes).map((q) => ({ id: q.id, module_id: q.module_id, title: q.title, min_score: q.min_score, max_attempts: q.max_attempts, required: q.required, attempts: mine.filter((a) => a.quiz_id === q.id) })),
    progress,
    unlocked,
    // null = progresso na conta ainda não disponível (o aparelho guarda)
    done: prog.error ? null : [...done.lessons],
    last: enroll.data?.last_lesson_id ?? null,
    completed_at: end.data?.completed_at ?? null,
    certificate: cert.data?.code ?? null,
  });
}
