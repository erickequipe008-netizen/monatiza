import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/adminServer";

export const runtime = "nodejs";

// Painel central → avisos para colunistas (aba Aprovação).

const TABLE_MISSING =
  "A tabela de avisos ainda não foi criada no Supabase (rode o script supabase/migrations/0032_colunistas_avisos_cursos.sql).";
const missing = (msg?: string) => !!msg && /columnist_messages/.test(msg) && /(does not exist|schema cache|not find)/i.test(msg);

// Lista avisos enviados + colunistas (para escolher o destinatário).
export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const [msgs, people] = await Promise.all([
    supabaseAdmin
      .from("columnist_messages")
      .select("id, user_id, kind, title, body, article_id, created_at")
      .order("created_at", { ascending: false })
      .limit(60),
    supabaseAdmin.from("journalists").select("id, name, display_name").order("name"),
  ]);

  return NextResponse.json({
    messages: msgs.data || [],
    columnists: people.data || [],
    setupNeeded: missing(msgs.error?.message),
  });
}

type Body =
  | { action: "send"; user_id?: string | null; title?: string; body?: string }
  | { action: "reject"; article_id?: number; feedback?: string }
  | { action: "approve"; article_id?: number; note?: string };

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as Body;

  // Comunicado / novidade
  if (b.action === "send") {
    const title = (b.title || "").trim().slice(0, 160);
    const body = (b.body || "").trim().slice(0, 4000);
    if (!title) return NextResponse.json({ error: "Escreva um título." }, { status: 400 });
    const { error } = await supabaseAdmin.from("columnist_messages").insert({
      user_id: b.user_id || null,
      kind: "comunicado",
      title,
      body: body || null,
      created_by: admin.id,
    });
    if (error) return NextResponse.json({ error: missing(error.message) ? TABLE_MISSING : error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // Aprovar ou rejeitar matéria (+ aviso para o autor)
  if (b.action === "reject" || b.action === "approve") {
    const id = Number(b.article_id);
    if (!id) return NextResponse.json({ error: "Matéria inválida" }, { status: 400 });
    const { data: art, error: aErr } = await supabaseAdmin
      .from("articles")
      .select("id, title, slug, author_id")
      .eq("id", id)
      .maybeSingle();
    if (aErr || !art) return NextResponse.json({ error: "Matéria não encontrada" }, { status: 404 });

    const status = b.action === "reject" ? "rejeitado" : "publicado";
    const { error: uErr } = await supabaseAdmin.from("articles").update({ status }).eq("id", id);
    if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });

    let warning: string | undefined;
    if (art.author_id) {
      const text = ((b.action === "reject" ? b.feedback : b.note) || "").trim().slice(0, 4000);
      const { error: mErr } = await supabaseAdmin.from("columnist_messages").insert(
        b.action === "reject"
          ? {
              user_id: art.author_id,
              kind: "rejeicao",
              title: `Matéria não aprovada: ${art.title}`,
              body: text || "A Redação não aprovou esta matéria. Revise o texto seguindo o Manual Editorial e envie novamente.",
              article_id: id,
              created_by: admin.id,
            }
          : {
              user_id: art.author_id,
              kind: "aprovacao",
              title: `Matéria publicada: ${art.title}`,
              body: text || `Sua matéria foi aprovada e já está no ar: https://www.monatiza.com/noticia/${art.slug}`,
              article_id: id,
              created_by: admin.id,
            }
      );
      if (mErr) warning = missing(mErr.message) ? TABLE_MISSING : mErr.message;
    }
    return NextResponse.json({ ok: true, status, warning });
  }

  return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Aviso inválido" }, { status: 400 });
  const { error } = await supabaseAdmin.from("columnist_messages").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
