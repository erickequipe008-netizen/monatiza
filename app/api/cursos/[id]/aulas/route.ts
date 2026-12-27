import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { columnistPlanStatus } from "@/lib/columnistAccess";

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

  const [m, l] = await Promise.all([
    supabaseAdmin.from("course_modules").select("id, title, position").eq("course_id", id).order("position").order("id"),
    supabaseAdmin
      .from("course_lessons")
      .select("id, module_id, title, description, kind, file_size, youtube_id, position")
      .eq("course_id", id)
      .order("position")
      .order("id"),
  ]);
  const unlocked = (await columnistPlanStatus(user.id)) === "active";
  const lessons = ((l.data || []) as Record<string, unknown>[]).map((x) => (unlocked ? x : { ...x, youtube_id: null }));
  const modules = ((m.data || []) as Record<string, unknown>[])
    .map((mod) => ({ ...mod, course_id: id, lessons: lessons.filter((x) => x.module_id === mod.id) }))
    .filter((mod) => mod.lessons.length > 0); // módulo vazio não aparece para o colunista
  return NextResponse.json({ course, modules, unlocked });
}
