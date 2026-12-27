import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { requireUser } from "@/lib/adminServer";
import { fulfillSchoolSession } from "@/lib/schoolServer";

export const runtime = "nodejs";

// Volta do pagamento: confere na Stripe e libera na hora, sem depender do tempo do webhook.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const { session_id } = (await req.json().catch(() => ({}))) as { session_id?: string };
  if (!session_id?.startsWith("cs_")) return NextResponse.json({ error: "Pagamento inválido" }, { status: 400 });
  try {
    const s = await getStripe().checkout.sessions.retrieve(session_id);
    if (s.metadata?.user_id !== user.id || !s.metadata?.type?.startsWith("escola_"))
      return NextResponse.json({ error: "Pagamento não encontrado" }, { status: 404 });
    return NextResponse.json({ paid: await fulfillSchoolSession(s), type: s.metadata.type });
  } catch (e) {
    console.error("escola confirmar:", e);
    return NextResponse.json({ error: "Não foi possível confirmar o pagamento." }, { status: 500 });
  }
}
