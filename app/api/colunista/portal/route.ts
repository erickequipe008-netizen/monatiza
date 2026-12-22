import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";

export const runtime = "nodejs";

// Portal do Stripe para o colunista regularizar o pagamento (cartão/Pix) da assinatura.
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
    const { data: plan } = await supabaseAdmin
      .from("columnist_plans")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!plan?.stripe_customer_id) return NextResponse.json({ error: "Assinatura não encontrada." }, { status: 400 });
    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "https://www.monatiza.com";
    const portal = await getStripe().billingPortal.sessions.create({
      customer: plan.stripe_customer_id,
      return_url: `${origin}/dashboard`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Erro ao abrir o pagamento" }, { status: 500 });
  }
}
