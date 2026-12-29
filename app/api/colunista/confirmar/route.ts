import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { requireUser } from "@/lib/adminServer";

export const runtime = "nodejs";

// Só consulta: o pagamento deste usuário já caiu? Quem libera o plano continua sendo o webhook.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const { session_id } = (await req.json().catch(() => ({}))) as { session_id?: string };
  if (!session_id?.startsWith("cs_")) return NextResponse.json({ error: "Pagamento inválido" }, { status: 400 });
  try {
    const s = await getStripe().checkout.sessions.retrieve(session_id);
    if (s.metadata?.user_id !== user.id || s.metadata?.type !== "columnist")
      return NextResponse.json({ error: "Pagamento não encontrado" }, { status: 404 });
    return NextResponse.json({ paid: s.payment_status === "paid", value: (s.amount_total ?? 0) / 100 });
  } catch (e) {
    console.error("colunista confirmar:", e);
    return NextResponse.json({ error: "Não foi possível confirmar o pagamento." }, { status: 500 });
  }
}
