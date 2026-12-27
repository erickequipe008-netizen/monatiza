import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fileLink } from "@/lib/courseFiles";
import { moduleLocked, touchEnrollment, viewerOf } from "@/lib/lms";

export const runtime = "nodejs";

const no = (error: string, status: number) => NextResponse.json({ error }, { status });

// Link temporário de UMA aula. Id negativo = arquivo do próprio curso (cursos de um arquivo só).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || !id) return no("Aula não encontrada", 404);
  const { data } = id < 0
    ? await supabaseAdmin.from("courses").select("title, kind, file_path, youtube_id, course_id:id").eq("id", -id).maybeSingle()
    : await supabaseAdmin.from("course_lessons").select("*").eq("id", id).maybeSingle();
  const a = data as { title: string; kind: string; file_path: string | null; youtube_id: string | null; course_id: number; module_id?: number; published?: boolean } | null;
  if (!a) return no("Aula não encontrada", 404);
  const v = await viewerOf(req, a.course_id);
  if ("error" in v) return no(v.error, v.status);
  if (a.published === false && !v.preview) return no("Aula não encontrada", 404);
  if (!v.unlocked) return no("Este curso não está liberado na sua conta.", 403);
  if (id > 0 && (await moduleLocked(v, a.module_id!))) return no("Conclua o módulo anterior para abrir esta aula.", 403);
  if (id > 0 && !v.preview) await touchEnrollment(v.userId, a.course_id, id);

  if (a.kind === "youtube" && a.youtube_id) return NextResponse.json({ youtube_id: a.youtube_id });
  if (a.kind === "texto") return NextResponse.json({ text: true });
  if (!a.file_path) return no("Esta aula ainda não tem conteúdo.", 404);
  const pdf = a.kind === "pdf";
  const download = pdf && new URL(req.url).searchParams.get("download") === "1";
  // vídeo e áudio: 3 h para não cair no meio; PDF: 30 min para ler
  const link = await fileLink(a.file_path, a.title, { seconds: pdf ? 1800 : 10800, download });
  return link ? NextResponse.json(link) : no("Arquivo indisponível", 500);
}
