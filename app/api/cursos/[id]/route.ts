import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { columnistPlanStatus } from "@/lib/columnistAccess";

export const runtime = "nodejs";

// Link temporário para baixar (PDF) ou assistir (vídeo) — só para quem está logado.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta para acessar." }, { status: 401 });
  // cursos só com plano de colunista ativo
  if ((await columnistPlanStatus(user.id)) !== "active")
    return NextResponse.json({ error: "Assine um plano de colunista para liberar os cursos." }, { status: 403 });
  const { id } = await ctx.params;
  const { data: c } = await supabaseAdmin
    .from("courses")
    .select("title, kind, file_path, youtube_id")
    .eq("id", Number(id))
    .maybeSingle();
  if (!c) return NextResponse.json({ error: "Curso não encontrado" }, { status: 404 });
  if (c.kind === "youtube" && c.youtube_id) return NextResponse.json({ youtube_id: c.youtube_id });
  if (!c.file_path) return NextResponse.json({ error: "Curso não encontrado" }, { status: 404 });

  // conteúdo hospedado fora (link de PDF ou vídeo): devolve o próprio link
  if (/^https?:\/\//i.test(c.file_path)) return NextResponse.json({ url: c.file_path, external: true });

  const isPdf = c.kind === "pdf";
  const ext = c.file_path.split(".").pop() || (isPdf ? "pdf" : "mp4");
  // nome do arquivo baixado sem acentos/símbolos (evita nome quebrado em alguns celulares)
  const fileName =
    c.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "curso";
  const { data, error } = await supabaseAdmin.storage
    .from("cursos")
    // PDF: 2 min e já baixa; vídeo: 3 h para assistir sem cair no meio
    .createSignedUrl(c.file_path, isPdf ? 120 : 60 * 60 * 3, isPdf ? { download: `${fileName}.${ext}` } : undefined);
  if (error || !data) return NextResponse.json({ error: "Arquivo indisponível" }, { status: 500 });
  return NextResponse.json({ url: data.signedUrl });
}
