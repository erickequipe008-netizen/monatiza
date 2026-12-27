import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { canOpen, getAccess } from "@/lib/schoolServer";

export const runtime = "nodejs";

const safeName = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "aula";

// Link temporário de UMA aula (vídeo para assistir, PDF para ler/baixar). Só plano ativo.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta para acessar." }, { status: 401 });

  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || !id) return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
  // id negativo: arquivo do próprio curso (cursos de um arquivo só)
  const { data: a } =
    id < 0
      ? await supabaseAdmin.from("courses").select("title, kind, file_path, youtube_id, course_id:id").eq("id", -id).maybeSingle()
      : await supabaseAdmin.from("course_lessons").select("title, kind, file_path, youtube_id, course_id").eq("id", id).maybeSingle();
  if (!a) return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
  const { data: c } = await supabaseAdmin.from("courses").select("*").eq("id", a.course_id).maybeSingle();
  if (!c || (c as { published?: boolean }).published === false)
    return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });

  if (!canOpen(c, await getAccess(user.id)))
    return NextResponse.json({ error: "Este curso não está liberado na sua conta." }, { status: 403 });

  if (a.kind === "youtube" && a.youtube_id) return NextResponse.json({ youtube_id: a.youtube_id });
  if (!a.file_path) return NextResponse.json({ error: "Aula sem conteúdo" }, { status: 404 });
  if (/^https?:\/\//i.test(a.file_path)) return NextResponse.json({ url: a.file_path, external: true });

  const isPdf = a.kind === "pdf";
  const ext = a.file_path.split(".").pop() || (isPdf ? "pdf" : "mp4");
  const url = new URL(req.url);
  const download = isPdf && url.searchParams.get("download") === "1";
  // vídeo: 3 h para assistir sem cair; PDF: 30 min para ler na tela (ou baixar)
  const { data, error } = await supabaseAdmin.storage
    .from("cursos")
    .createSignedUrl(a.file_path, isPdf ? 60 * 30 : 60 * 60 * 3, download ? { download: `${safeName(a.title)}.${ext}` } : undefined);
  if (error || !data) return NextResponse.json({ error: "Arquivo indisponível" }, { status: 500 });
  return NextResponse.json({ url: data.signedUrl });
}
