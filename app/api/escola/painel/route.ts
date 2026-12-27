import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { canOpen, getAccess, lessonCounts, planOf, schoolCourseRows, toPublic } from "@/lib/schoolServer";
import type { StudentCourse } from "@/lib/school";

export const runtime = "nodejs";

// Tudo o que o painel do aluno mostra: plano, cursos, progresso e pagamentos.
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  const [access, rows, counts, prog, pays] = await Promise.all([
    getAccess(user.id),
    schoolCourseRows(),
    lessonCounts(),
    supabaseAdmin.from("lesson_progress").select("lesson_id, completed_at, course_lessons(course_id)").eq("user_id", user.id).order("completed_at", { ascending: false }),
    supabaseAdmin
      .from("student_payments")
      .select("id, kind, description, amount_cents, refunded_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  // comprou e o curso saiu da vitrine depois: continua com ele
  const missing = [...access.purchased].filter((id) => !rows.some((r) => r.id === id));
  if (missing.length) {
    const { data } = await supabaseAdmin.from("courses").select("*").in("id", missing);
    rows.push(...((data || []) as Record<string, unknown>[]).filter((c) => c.published !== false));
  }

  const done = new Map<number, number>();
  let last: number | null = null;
  for (const p of (prog.data || []) as unknown as { course_lessons: { course_id: number } | null }[]) {
    const id = p.course_lessons?.course_id;
    if (!id) continue;
    if (last === null) last = id;
    done.set(id, (done.get(id) || 0) + 1);
  }

  const weekAgo = Date.now() - 7 * 864e5;
  const activity = ((prog.data || []) as unknown as { completed_at: string }[])
    .map((p) => p.completed_at)
    .filter((d) => new Date(d).getTime() > weekAgo);

  const courses: StudentCourse[] = rows.map((c) => ({
    ...toPublic(c, counts.get(c.id as number) ?? 0),
    open: canOpen(c, access),
    done: done.get(c.id as number) ?? 0,
  }));
  return NextResponse.json({ plan: planOf(access.sub), courses, last, activity, payments: pays.data || [] });
}
