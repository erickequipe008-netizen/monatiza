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

  const courses = (data || []).map((c: Record<string, unknown>) =>
    unlocked ? c : { ...c, file_path: c.file_path ? "locked" : null, youtube_id: null }
  );
  return NextResponse.json({ courses, unlocked, status });
}
