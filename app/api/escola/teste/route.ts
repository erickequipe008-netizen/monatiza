import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { audienceOf, canOpen, getAccess, planOf, startTrial } from "@/lib/schoolServer";

export const runtime = "nodejs";

const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Começa o teste grátis em um curso. Não passa pela Stripe: nada é cobrado.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return no("Entre na sua conta para continuar.", 401);
  const { course_id } = (await req.json().catch(() => ({}))) as { course_id?: number };
  const id = Number(course_id);
  if (!id) return no("Escolha um curso.");
  try {
    const { data } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
    if (!data || data.published === false || audienceOf(data) === "colunistas") return no("Curso não encontrado.", 404);
    const access = await getAccess(user.id);
    if (!planOf(access.sub).canTrial) return no("O teste grátis vale uma vez por conta.", 409);
    if (canOpen(data, access)) return no("Você já tem acesso a este curso.", 409);
    if (!(await startTrial(user.id, id))) return no("O teste grátis vale uma vez por conta.", 409);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("escola teste:", e);
    return no("Não foi possível começar o teste. Tente de novo.", 500);
  }
}
