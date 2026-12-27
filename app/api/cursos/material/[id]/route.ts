import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fileLink } from "@/lib/courseFiles";
import { moduleLocked, treeOf, viewerOf, visible } from "@/lib/lms";

export const runtime = "nodejs";

// Baixa um material da aula ou do módulo.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const no = (error: string, status: number) => NextResponse.json({ error }, { status });
  const { data: m } = await supabaseAdmin.from("course_materials").select("*").eq("id", Number((await ctx.params).id)).maybeSingle();
  if (!m) return no("Material não encontrado", 404);
  const v = await viewerOf(req, m.course_id);
  if ("error" in v) return no(v.error, v.status);
  if (!v.unlocked) return no("Este curso não está liberado na sua conta.", 403);
  const t = await treeOf(m.course_id);
  if (!v.preview && !visible(t).materials.some((x) => x.id === m.id)) return no("Material não encontrado", 404);
  const mod = m.module_id ?? t.modules.find((x) => x.lessons.some((l) => l.id === m.lesson_id))?.id;
  if (await moduleLocked(v, mod ?? null)) return no("Conclua o módulo anterior para baixar este material.", 403);
  const link = await fileLink(m.file_path, m.title, { seconds: 300, download: true });
  return link ? NextResponse.json(link) : no("Arquivo indisponível", 500);
}
