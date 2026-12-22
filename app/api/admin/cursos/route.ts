import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, isSetupMissing, SETUP_HINT } from "@/lib/adminServer";

export const runtime = "nodejs";

const FILES = "cursos"; // privado: PDFs e vídeos
const COVERS = "cursos-capas"; // público: capas

// Lista os cursos (painel central).
export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const { data, error } = await supabaseAdmin.from("courses").select("*").order("created_at", { ascending: false });
  const covers = await supabaseAdmin.storage.getBucket(COVERS);
  const hasCoverCol = !data?.length || "cover_url" in (data[0] as Record<string, unknown>);
  return NextResponse.json({
    courses: data || [],
    setupNeeded: isSetupMissing(error?.message) || !!covers.error || !hasCoverCol,
  });
}

type Body =
  | { action: "upload-url"; filename?: string; target?: "file" | "cover" }
  | {
      action: "create";
      title?: string;
      description?: string;
      kind?: "pdf" | "video" | "youtube";
      file_path?: string; // caminho no bucket OU link externo (https://…)
      file_size?: number;
      youtube_id?: string;
      cover_url?: string;
    }
  | { action: "update"; id?: number; cover_url?: string | null; title?: string; description?: string };

const clean = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]+/g, "-")
    .slice(-80);

/** Caminho da capa a partir da URL pública (para apagar o arquivo antigo). */
const coverPath = (url?: string | null) => (url ? url.split(`/${COVERS}/`)[1]?.split("?")[0] ?? null : null);

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as Body;

  // 1) link de envio direto do navegador para o Supabase (arquivo do curso ou capa)
  if (b.action === "upload-url") {
    const bucket = b.target === "cover" ? COVERS : FILES;
    const path = `${Date.now()}-${clean(b.filename || "arquivo")}`;
    const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data)
      return NextResponse.json({ error: isSetupMissing(error?.message) ? SETUP_HINT : error?.message }, { status: 500 });
    const publicUrl = bucket === COVERS ? supabaseAdmin.storage.from(COVERS).getPublicUrl(data.path).data.publicUrl : null;
    return NextResponse.json({ bucket, path: data.path, token: data.token, publicUrl });
  }

  // 2) publica o curso e avisa todos os colunistas
  if (b.action === "create") {
    const title = (b.title || "").trim().slice(0, 160);
    if (!title) return NextResponse.json({ error: "Dê um título ao curso." }, { status: 400 });
    const kind = b.kind === "video" || b.kind === "youtube" ? b.kind : "pdf";
    if (kind === "youtube" ? !b.youtube_id : !b.file_path)
      return NextResponse.json({ error: "Falta o arquivo ou o link do curso." }, { status: 400 });

    const row: Record<string, unknown> = {
      title,
      description: (b.description || "").trim().slice(0, 600) || null,
      kind,
      file_path: kind === "youtube" ? null : b.file_path,
      file_size: kind === "youtube" ? null : Number(b.file_size) || null,
      youtube_id: kind === "youtube" ? b.youtube_id : null,
      created_by: admin.id,
    };
    if (b.cover_url) row.cover_url = b.cover_url;

    const { error } = await supabaseAdmin.from("courses").insert(row);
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

  // 3) troca a capa (ou título/descrição) de um curso publicado
  if (b.action === "update") {
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Curso inválido" }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (b.cover_url !== undefined) {
      const { data: old } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
      const oldPath = coverPath((old as { cover_url?: string } | null)?.cover_url);
      if (oldPath) await supabaseAdmin.storage.from(COVERS).remove([oldPath]);
      patch.cover_url = b.cover_url || null;
    }
    if (b.title !== undefined) patch.title = b.title.trim().slice(0, 160);
    if (b.description !== undefined) patch.description = b.description.trim().slice(0, 600) || null;
    const { error } = await supabaseAdmin.from("courses").update(patch).eq("id", id);
    if (error) return NextResponse.json({ error: isSetupMissing(error.message) ? SETUP_HINT : error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
}

// Remove o curso, o arquivo e a capa.
export async function DELETE(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Curso inválido" }, { status: 400 });
  const { data } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
  const row = data as { file_path?: string | null; cover_url?: string | null } | null;
  if (row?.file_path && !/^https?:\/\//i.test(row.file_path)) await supabaseAdmin.storage.from(FILES).remove([row.file_path]);
  const cp = coverPath(row?.cover_url);
  if (cp) await supabaseAdmin.storage.from(COVERS).remove([cp]);
  const { error } = await supabaseAdmin.from("courses").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
