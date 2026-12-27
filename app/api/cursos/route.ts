import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { columnistPlanStatus } from "@/lib/columnistAccess";

export const runtime = "nodejs";

// Lista da aba Cursos. Todo colunista vê títulos e capas; os links/vídeos
// só vão para quem tem plano de colunista ativo.
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  const status = await columnistPlanStatus(user.id);
  const unlocked = status === "active";
  const { data, error } = await supabaseAdmin.from("courses").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ courses: [], unlocked, status });

  // aulas por curso (cursos completos); rascunhos não aparecem
  const counts = new Map<number, number>();
  const { data: ls } = await supabaseAdmin.from("course_lessons").select("course_id");
  for (const r of (ls || []) as { course_id: number }[]) counts.set(r.course_id, (counts.get(r.course_id) || 0) + 1);

  const courses = (data || [])
    // cursos feitos só para alunos da Escola não entram no painel do colunista
    .filter((c: Record<string, unknown>) => c.published !== false && c.audience !== "alunos")
    .map((c: Record<string, unknown>) => {
      const row = { ...c, lessons_count: counts.get(c.id as number) ?? 0 };
      return unlocked ? row : { ...row, file_path: c.file_path ? "locked" : null, youtube_id: null };
    });
  return NextResponse.json({ courses, unlocked, status });
}
