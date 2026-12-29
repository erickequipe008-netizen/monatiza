import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const FIELDS = ["nome_empresa", "cargo", "biografia", "instagram", "linkedin", "whatsapp", "site", "tema_materia", "observacoes"] as const;

// Briefing do cliente da revista. Quem tem o link do pedido (token secreto) pode enviar.
export async function POST(req: Request) {
  const no = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });
  try {
    const body = (await req.json()) as Record<string, unknown>;
    if (typeof body.token !== "string" || body.token.length < 20) return no("Pedido não encontrado", 404);

    const { data: order } = await supabaseAdmin.from("magazine_orders").select("id").eq("token", body.token).maybeSingle();
    if (!order) return no("Pedido não encontrado", 404);

    const values = Object.fromEntries(FIELDS.map((f) => [f, typeof body[f] === "string" ? (body[f] as string).slice(0, 5000) : null]));
    const { error } = await supabaseAdmin.from("magazine_forms").insert({ order_id: order.id, ...values });
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("magazine_orders").update({ status: "formulario_enviado" }).eq("id", order.id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("formulário da revista:", e instanceof Error ? e.message : e);
    return no("Não foi possível enviar. Tente de novo.", 500);
  }
}
