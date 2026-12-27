import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { canOpen, getAccess, planOf, schoolCourseRows, toPublic } from "@/lib/schoolServer";
import { doneOf, progressFor, treesOf, visible } from "@/lib/lms";
import type { StudentCourse, StudentTrack } from "@/lib/school";

export const runtime = "nodejs";

type Row = Record<string, unknown>;

// Tudo o que o painel do aluno mostra: cursos, progresso, trilhas, certificados e plano.
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const mine = (t: string, cols: string) => supabaseAdmin.from(t).select(cols).eq("user_id", user.id);

  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const [access, rows, done, recent, pays, ends, certs, enrolls, tracks, items] = await Promise.all([
    getAccess(user.id),
    schoolCourseRows(),
    doneOf(user.id),
    mine("lesson_progress", "completed_at").gte("completed_at", weekAgo).limit(1000),
    mine("student_payments", "id, kind, description, amount_cents, refunded_at, created_at").order("created_at", { ascending: false }).limit(24),
    mine("course_completions", "course_id, course_title, completed_at").order("completed_at", { ascending: false }),
    mine("course_certificates", "code, course_id, course_title, issued_at").order("issued_at", { ascending: false }),
    mine("course_enrollments", "course_id, last_access_at").order("last_access_at", { ascending: false }),
    supabaseAdmin.from("learning_tracks").select("*").eq("published", true).order("position").order("id"),
    supabaseAdmin.from("learning_track_items").select("*").order("position").order("id"),
  ]);

  // comprou e o curso saiu da vitrine depois: continua com ele
  const missing = [...access.purchased].filter((id) => !rows.some((r) => r.id === id));
  if (missing.length) {
    const { data } = await supabaseAdmin.from("courses").select("*").in("id", missing);
    rows.push(...((data || []) as Row[]).filter((c) => c.published !== false));
  }

  const trees = await treesOf(rows.map((c) => c.id as number));
  const ended = (ends.data || []) as unknown as { course_id: number | null; completed_at: string }[];
  const state = new Map(
    rows.map((c) => {
      const t = visible(trees.get(c.id as number)!);
      return [c.id as number, { t, p: progressFor(c, t, done) }];
    })
  );
  const courses: StudentCourse[] = rows.map((c) => {
    const { t, p } = state.get(c.id as number)!;
    return {
      ...toPublic(c, t.modules.reduce((n, m) => n + m.lessons.length, 0)),
      open: canOpen(c, access),
      done: p.done,
      required: p.required,
      pct: p.pct,
      complete: p.complete,
      completed_at: ended.find((e) => e.course_id === c.id)?.completed_at ?? null,
    };
  });

  // trilhas: cada item aponta para um curso, módulo ou aula que já existe
  const all = (items.data || []) as { track_id: number; course_id: number | null; module_id: number | null; lesson_id: number | null }[];
  const trackList: StudentTrack[] = ((tracks.data || []) as Row[])
    .map((t) => {
      const list = all.filter((i) => i.track_id === t.id).flatMap((i): StudentTrack["items"] => {
        for (const c of courses) {
          const { t: tree, p } = state.get(c.id)!;
          const base = { course_id: c.id, course_title: c.title, open: c.open };
          if (i.course_id === c.id) return [{ ...base, type: "curso", title: c.title, done: p.complete }];
          const m = tree.modules.find((x) => x.id === i.module_id);
          if (m) return [{ ...base, type: "modulo", title: m.title, done: p.modules[m.id].complete }];
          const l = tree.modules.flatMap((x) => x.lessons).find((x) => x.id === i.lesson_id);
          if (l) return [{ ...base, type: "aula", title: l.title, done: done.lessons.has(l.id) }];
        }
        return []; // conteúdo fora do ar: some da trilha
      });
      return {
        id: t.id as number,
        title: t.title as string,
        description: (t.description as string) || null,
        level: (t.level as string) || null,
        goal: (t.goal as string) || null,
        items: list,
        pct: list.length ? Math.floor((list.filter((x) => x.done).length / list.length) * 100) : 0,
      };
    })
    .filter((t) => t.items.length > 0);

  return NextResponse.json({
    plan: planOf(access.sub),
    courses,
    last: ((enrolls.data || [])[0] as unknown as { course_id: number } | undefined)?.course_id ?? null,
    activity: ((recent.data || []) as unknown as { completed_at: string }[]).map((r) => r.completed_at),
    payments: pays.data || [],
    completions: ended,
    certificates: certs.data || [],
    tracks: trackList,
  });
}
