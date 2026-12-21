import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, isSetupMissing, SETUP_HINT } from "@/lib/adminServer";

export const runtime = "nodejs";

const BUCKET = "cursos";

// Lista os cursos (painel central).
export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const { data, error } = await supabaseAdmin
    .from("courses")
    .select("id, title, description, kind, file_path, file_size, youtube_id, created_at")
    .order("created_at", { ascending: false });
  return NextResponse.json({ courses: data || [], setupNeeded: isSetupMissing(error?.message) });
}

type Body =
  | { action: "upload-url"; filename?: string }
  | {
      action: "create";
      title?: string;
      description?: string;
      kind?: "pdf" | "video" | "youtube";
      file_path?: string;
      file_size?: number;
      youtube_id?: string;
    };

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as Body;

  // 1) link de envio direto do navegador para o bucket privado (sem passar pelo servidor)
  if (b.action === "upload-url") {
    const name = (b.filename || "arquivo")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w.-]+/g, "-")
      .slice(-80);
    const path = `${Date.now()}-${name}`;
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data)
      return NextResponse.json({ error: isSetupMissing(error?.message) ? SETUP_HINT : error?.message }, { status: 500 });
    return NextResponse.json({ path: data.path, token: data.token });
  }

  // 2) publica o curso e avisa todos os colunistas
  if (b.action === "create") {
    const title = (b.title || "").trim().slice(0, 160);
    if (!title) return NextResponse.json({ error: "Dê um título ao curso." }, { status: 400 });
    const kind = b.kind === "video" || b.kind === "youtube" ? b.kind : "pdf";
    if (kind === "youtube" ? !b.youtube_id : !b.file_path)
      return NextResponse.json({ error: "Falta o arquivo ou o link do vídeo." }, { status: 400 });

    const { error } = await supabaseAdmin.from("courses").insert({
      title,
      description: (b.description || "").trim().slice(0, 600) || null,
      kind,
      file_path: kind === "youtube" ? null : b.file_path,
      file_size: kind === "youtube" ? null : Number(b.file_size) || null,
      youtube_id: kind === "youtube" ? b.youtube_id : null,
      created_by: admin.id,
    });
    if (error) return NextResponse.json({ error: isSetupMissing(error.message) ? SETUP_HINT : error.message }, { status: 500 });

    await supabaseAdmin.from("columnist_messages").insert({
      user_id: null,
      kind: "comunicado",
      title: `Novo curso: ${title}`,
      body: "Já está disponível na aba Cursos do seu painel.",
      created_by: admin.id,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
}

// Remove o curso e o arquivo do bucket.
export async function DELETE(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Curso inválido" }, { status: 400 });
  const { data: row } = await supabaseAdmin.from("courses").select("file_path").eq("id", id).maybeSingle();
  if (row?.file_path) await supabaseAdmin.storage.from(BUCKET).remove([row.file_path]);
  const { error } = await supabaseAdmin.from("courses").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
