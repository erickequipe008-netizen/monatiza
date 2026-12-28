import { NextResponse } from "next/server";
import { requireAdmin, isSetupMissing } from "@/lib/adminServer";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type Row = { id: number; article_id: number; user_id: string; content: string; status: string; created_at: string };

// Moderação: comentários denunciados primeiro, depois os mais recentes.
export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  const { data: reports, error } = await db.from("article_comment_reports").select("comment_id").eq("status", "pending").limit(1000);
  if (error) return NextResponse.json(isSetupMissing(error.message) ? { setup: true, items: [] } : { error: error.message }, { status: isSetupMissing(error.message) ? 200 : 500 });
  const count = new Map<number, number>();
  (reports || []).forEach((r) => count.set(r.comment_id, (count.get(r.comment_id) || 0) + 1));

  const cols = "id, article_id, user_id, content, status, created_at";
  const [{ data: latest }, { data: flagged }] = await Promise.all([
    db.from("article_comments").select(cols).neq("status", "removed").order("id", { ascending: false }).limit(50),
    count.size ? db.from("article_comments").select(cols).neq("status", "removed").in("id", [...count.keys()]) : Promise.resolve({ data: [] }),
  ]);
  const rows = [...new Map([...((flagged || []) as Row[]), ...((latest || []) as Row[])].map((r) => [r.id, r])).values()];
  const [{ data: arts }, { data: people }] = await Promise.all([
    rows.length ? db.from("articles").select("id, title, slug").in("id", [...new Set(rows.map((r) => r.article_id))]) : Promise.resolve({ data: [] }),
    rows.length ? db.from("community_profiles").select("user_id, handle, display_name").in("user_id", [...new Set(rows.map((r) => r.user_id))]) : Promise.resolve({ data: [] }),
  ]);
  const art = new Map((arts || []).map((a) => [a.id, a]));
  const who = new Map((people || []).map((p) => [p.user_id, p]));
  const items = rows
    .map((r) => ({
      id: r.id,
      content: r.content,
      status: r.status,
      created_at: r.created_at,
      reports: count.get(r.id) || 0,
      author: who.get(r.user_id)?.display_name || who.get(r.user_id)?.handle || "Leitor",
      article: art.get(r.article_id) ?? null,
    }))
    .sort((a, b) => b.reports - a.reports || b.id - a.id);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  const { id, action } = (await req.json().catch(() => ({}))) as { id?: number; action?: string };
  if (!Number(id) || !["excluir", "manter"].includes(action || "")) return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
  const keep = action === "manter";
  const { error } = await db.from("article_comments").update({ status: keep ? "visible" : "removed" }).eq("id", Number(id));
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await db.from("article_comment_reports").update({ status: keep ? "dismissed" : "resolved" }).eq("comment_id", Number(id)).eq("status", "pending");
  return NextResponse.json({ ok: true });
}
