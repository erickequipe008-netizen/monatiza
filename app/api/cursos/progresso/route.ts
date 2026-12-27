import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";

export const runtime = "nodejs";

// Marca ou desmarca aulas como concluídas na conta de quem está logado.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { lessons?: unknown; done?: boolean };
  const ids = (Array.isArray(b.lessons) ? b.lessons : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 500);
  if (!ids.length) return NextResponse.json({ error: "Aula inválida" }, { status: 400 });
  const t = supabaseAdmin.from("lesson_progress");
  const { error } =
    b.done === false
      ? await t.delete().eq("user_id", user.id).in("lesson_id", ids)
      : await t.upsert(ids.map((lesson_id) => ({ user_id: user.id, lesson_id })), { onConflict: "user_id,lesson_id", ignoreDuplicates: true });
  return error ? NextResponse.json({ error: "Não foi possível salvar." }, { status: 500 }) : NextResponse.json({ ok: true });
}
