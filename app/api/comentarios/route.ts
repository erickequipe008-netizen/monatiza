import { NextResponse } from "next/server";
import { requireAdmin, requireUser, isSetupMissing } from "@/lib/adminServer";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { checkComment, type ArticleComment, type CommentsPage } from "@/lib/comments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const no = (error: string, status = 400) => NextResponse.json({ error }, { status });
const PAGE = 20;
const COLS = "id, parent_id, content, created_at, user_id";
type Row = { id: number; parent_id: number | null; content: string; created_at: string; user_id: string };

const db = supabaseAdmin;
const visible = () => db.from("article_comments").select(COLS).eq("status", "visible");

async function hasProfile(userId: string) {
  const { data } = await db.from("community_profiles").select("user_id").eq("user_id", userId).maybeSingle();
  return !!data;
}

/** Junta autor, curtidas e o que é do leitor. Nunca devolve e-mail nem id de usuário. */
async function dress(rows: Row[], me?: string): Promise<ArticleComment[]> {
  if (!rows.length) return [];
  const [{ data: people }, { data: likes }] = await Promise.all([
    db.from("community_profiles").select("user_id, handle, display_name, avatar_url, verified, verified_tier").in("user_id", [...new Set(rows.map((r) => r.user_id))]),
    db.from("article_comment_likes").select("comment_id, user_id").in("comment_id", rows.map((r) => r.id)),
  ]);
  const byId = new Map((people || []).map((p) => [p.user_id, p]));
  return rows.map((r) => {
    const p = byId.get(r.user_id);
    const l = (likes || []).filter((x) => x.comment_id === r.id);
    return {
      id: r.id,
      parent_id: r.parent_id,
      content: r.content,
      created_at: r.created_at,
      author: { name: p?.display_name || p?.handle || "Leitor", handle: p?.handle ?? null, avatar: p?.avatar_url ?? null, verified: !!p?.verified, tier: p?.verified_tier ?? null },
      likes: l.length,
      liked: !!me && l.some((x) => x.user_id === me),
      mine: r.user_id === me,
    };
  });
}

// Lista pública: comentários mais novos primeiro, respostas em ordem de chegada.
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const article = Number(sp.get("artigo"));
  const before = Number(sp.get("antes"));
  if (!Number.isSafeInteger(article) || article <= 0) return no("Matéria não informada");
  const user = await requireUser(req);

  let q = visible().eq("article_id", article).is("parent_id", null).order("id", { ascending: false }).limit(PAGE + 1);
  if (before > 0) q = q.lt("id", before);
  const { data, error } = await q;
  const closed: CommentsPage = { open: false, total: 0, comments: [], next: null, me: "visitante", admin: false };
  if (error) {
    if (!isSetupMissing(error.message)) console.error("comentários:", error.message);
    return NextResponse.json(closed); // tabela ainda não criada: a seção não aparece
  }
  const roots = ((data || []) as Row[]).slice(0, PAGE);
  const [{ data: replies }, { count }, profile, admin] = await Promise.all([
    roots.length ? visible().in("parent_id", roots.map((r) => r.id)).order("id").limit(400) : Promise.resolve({ data: [] }),
    db.from("article_comments").select("id", { count: "exact", head: true }).eq("article_id", article).eq("status", "visible"),
    user ? hasProfile(user.id) : false,
    user ? requireAdmin(req) : null,
  ]);
  const page: CommentsPage = {
    open: true,
    total: count ?? 0,
    comments: await dress([...roots, ...((replies || []) as Row[])], user?.id),
    next: (data || []).length > PAGE ? roots[roots.length - 1].id : null,
    me: !user ? "visitante" : profile ? "ok" : "sem_perfil",
    admin: !!admin,
  };
  return NextResponse.json(page);
}

// Publica, curte e denuncia. Exige login e perfil do app.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return no("Entre na sua conta para comentar.", 401);
  if (!(await hasProfile(user.id))) return no("Complete seu perfil para participar.", 403);
  const b = (await req.json().catch(() => ({}))) as { action?: string; article_id?: number; parent_id?: number; content?: string; id?: number; on?: boolean };

  if (b.action === "curtir" || b.action === "denunciar") {
    const { data: c } = await visible().eq("id", Number(b.id) || 0).maybeSingle();
    if (!c) return no("Comentário não encontrado.", 404);
    const key = { comment_id: c.id, user_id: user.id };
    if (b.action === "curtir") {
      const { error } = b.on
        ? await db.from("article_comment_likes").upsert(key, { onConflict: "comment_id,user_id", ignoreDuplicates: true })
        : await db.from("article_comment_likes").delete().match(key);
      return error ? no("Não foi possível curtir.", 500) : NextResponse.json({ ok: true });
    }
    if (c.user_id === user.id) return no("Este comentário é seu.");
    const { error } = await db.from("article_comment_reports").upsert(key, { onConflict: "comment_id,user_id", ignoreDuplicates: true });
    if (error) return no("Não foi possível denunciar.", 500);
    // três pessoas denunciaram: sai do ar até a Redação decidir
    const { count } = await db.from("article_comment_reports").select("comment_id", { count: "exact", head: true }).eq("comment_id", c.id).eq("status", "pending");
    if ((count ?? 0) >= 3) await db.from("article_comments").update({ status: "hidden" }).eq("id", c.id);
    return NextResponse.json({ ok: true });
  }

  const checked = checkComment(b.content);
  if ("error" in checked) return no(checked.error);
  const article = Number(b.article_id);
  const { data: art } = await db.from("articles").select("id").eq("id", Number.isSafeInteger(article) ? article : 0).eq("status", "publicado").maybeSingle();
  if (!art) return no("Matéria não encontrada.", 404);

  let parent: number | null = null;
  if (b.parent_id) {
    const { data: p } = await visible().eq("id", Number(b.parent_id) || 0).eq("article_id", art.id).maybeSingle();
    if (!p) return no("O comentário que você respondeu não está mais disponível.", 404);
    parent = (p as Row).parent_id ?? (p as Row).id; // um nível só de respostas
  }

  // contra spam: 1 a cada 15 segundos, 10 a cada 10 minutos, sem texto repetido
  const { data: recent } = await db
    .from("article_comments")
    .select("content, created_at")
    .eq("user_id", user.id)
    .gte("created_at", new Date(Date.now() - 600_000).toISOString())
    .order("created_at", { ascending: false })
    .limit(10);
  const last = recent || [];
  if (last.length >= 10 || (last[0] && Date.now() - new Date(last[0].created_at).getTime() < 15_000)) return no("Aguarde um pouco antes de comentar de novo.", 429);
  if (last.some((r) => r.content === checked.text)) return no("Você já publicou este comentário.", 409);

  const { data: row, error } = await db.from("article_comments").insert({ article_id: art.id, user_id: user.id, parent_id: parent, content: checked.text }).select(COLS).single();
  if (error) {
    console.error("comentários:", error.message);
    return no("Não foi possível publicar. Tente de novo.", 500);
  }
  return NextResponse.json({ comment: (await dress([row as Row], user.id))[0] });
}

// O autor apaga o próprio; o admin apaga qualquer um.
export async function DELETE(req: Request) {
  const user = await requireUser(req);
  if (!user) return no("Entre na sua conta.", 401);
  const id = Number(new URL(req.url).searchParams.get("id")) || 0;
  const { data: c } = await visible().eq("id", id).maybeSingle();
  if (!c) return no("Comentário não encontrado.", 404);
  if (c.user_id !== user.id && !(await requireAdmin(req))) return no("Você só pode excluir os seus comentários.", 403);
  const { error } = await db.from("article_comments").update({ status: "removed" }).eq("id", id);
  return error ? no("Não foi possível excluir.", 500) : NextResponse.json({ ok: true });
}
