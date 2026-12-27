import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { audienceOf, canOpen, getAccess, toPublic } from "@/lib/schoolServer";

export const runtime = "nodejs";

// Módulos e aulas de um curso publicado (títulos, tipos e tamanhos — sem links).
// Quem não tem plano ativo vê a grade, mas as aulas ficam travadas.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const id = Number((await ctx.params).id);
  const { data: course } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
  if (!course || (course as { published?: boolean }).published === false)
    return NextResponse.json({ error: "Curso não encontrado" }, { status: 404 });

  const access = await getAccess(user.id);
  const unlocked = canOpen(course, access);
  // quem não tem acesso só vê a grade dos cursos que são da sua área
  if (!unlocked && course.audience === "alunos" && !course.slug)
    return NextResponse.json({ error: "Curso não encontrado" }, { status: 404 });

  const [m, l, p] = await Promise.all([
    supabaseAdmin.from("course_modules").select("id, title, position").eq("course_id", id).order("position").order("id"),
    supabaseAdmin
      .from("course_lessons")
      .select("id, module_id, title, description, kind, file_size, youtube_id, position")
      .eq("course_id", id)
      .order("position")
      .order("id"),
    supabaseAdmin.from("lesson_progress").select("lesson_id").eq("user_id", user.id),
  ]);
  const lessons = ((l.data || []) as Record<string, unknown>[]).map((x) => (unlocked ? x : { ...x, youtube_id: null }));
  const modules = ((m.data || []) as Record<string, unknown>[])
    .map((mod) => ({ ...mod, course_id: id, lessons: lessons.filter((x) => x.module_id === mod.id) }))
    .filter((mod) => mod.lessons.length > 0); // módulo vazio não aparece para o colunista
  // curso de um arquivo só: vira um curso de uma aula (id negativo = arquivo do próprio curso)
  if (!modules.length && (course.file_path || course.youtube_id))
    modules.push({
      id: -id,
      title: course.title,
      position: 0,
      course_id: id,
      lessons: [{ id: -id, module_id: -id, title: course.title, kind: course.kind, file_size: course.file_size, position: 0 }],
    } as (typeof modules)[number]);
  return NextResponse.json({
    course: { ...toPublic(course, lessons.length), audience: audienceOf(course) },
    modules,
    unlocked,
    // null = progresso na conta ainda não disponível (o aparelho guarda)
    done: p.error ? null : (p.data || []).map((x) => x.lesson_id),
  });
}
