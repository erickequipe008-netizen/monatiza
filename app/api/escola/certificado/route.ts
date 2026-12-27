import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { issueCertificate } from "@/lib/lms";

export const runtime = "nodejs";

// Emite o certificado (uma vez) com o nome confirmado pelo aluno.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { course_id?: number; name?: string };
  const name = (b.name || "").replace(/\s+/g, " ").trim().slice(0, 100);
  if (name.split(" ").length < 2) return NextResponse.json({ error: "Escreva seu nome completo, como deve sair no certificado." }, { status: 400 });
  const { data: c } = await supabaseAdmin.from("courses").select("*").eq("id", Number(b.course_id)).maybeSingle();
  if (!c) return NextResponse.json({ error: "Curso não encontrado" }, { status: 404 });
  const r = await issueCertificate(user.id, c, name);
  return r.code ? NextResponse.json(r) : NextResponse.json(r, { status: 409 });
}
