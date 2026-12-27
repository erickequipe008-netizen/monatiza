import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { doneOf, progressFor, refreshCompletion, treeOf, viewerOf, visible } from "@/lib/lms";

export const runtime = "nodejs";

// Marca ou desmarca aulas de UM curso na conta de quem está logado e devolve o progresso novo.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { course_id?: number; lessons?: unknown; done?: boolean };
  const ids = (Array.isArray(b.lessons) ? b.lessons : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 500);
  const v = await viewerOf(req, Number(b.course_id));
  if ("error" in v) return NextResponse.json({ error: v.error }, { status: v.status });
  if (!v.unlocked) return NextResponse.json({ error: "Este curso não está liberado na sua conta." }, { status: 403 });

  const t = visible(await treeOf(v.course.id as number));
  const now = progressFor(v.course, t, await doneOf(v.userId));
  // só aulas deste curso, publicadas e de módulos já liberados
  const ok = new Set(t.modules.filter((m) => !now.modules[m.id].locked).flatMap((m) => m.lessons.map((l) => l.id)));
  const lessons = ids.filter((id) => ok.has(id));
  if (!lessons.length) return NextResponse.json({ error: "Aula inválida" }, { status: 400 });

  const q = supabaseAdmin.from("lesson_progress");
  const { error } =
    b.done === false
      ? await q.delete().eq("user_id", v.userId).in("lesson_id", lessons)
      : await q.upsert(lessons.map((lesson_id) => ({ user_id: v.userId, lesson_id })), { onConflict: "user_id,lesson_id", ignoreDuplicates: true });
  if (error) return NextResponse.json({ error: "Não foi possível salvar." }, { status: 500 });
  return NextResponse.json({ progress: await refreshCompletion(v.userId, v.course) });
}
