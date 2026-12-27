import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { requireUser } from "@/lib/adminServer";
import { getSub, planOf, syncStudentSub } from "@/lib/schoolServer";

export const runtime = "nodejs";

const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Cancelar, reativar e trocar o cartão do plano mensal, tudo pelo painel do aluno.
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return no("Entre na sua conta.", 401);
  const { action } = (await req.json().catch(() => ({}))) as { action?: string };
  const row = await getSub(user.id);
  if (!row?.stripe_subscription_id || row.plan !== "mensal" || row.status === "canceled") return no("Você não tem um plano mensal ativo.", 404);
  const stripe = getStripe();

  try {
    if (action === "cancelar") {
      // com pagamento pendente não há período pago a usar: encerra já
      const sub =
        row.status === "active"
          ? await stripe.subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: true })
          : await stripe.subscriptions.cancel(row.stripe_subscription_id);
      await syncStudentSub(sub);
    } else if (action === "reativar") {
      await syncStudentSub(await stripe.subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: false }));
    } else if (action === "cartao") {
      if (!row.stripe_customer_id) return no("Não foi possível trocar o cartão.", 409);
      const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "https://www.monatiza.com";
      const s = await stripe.checkout.sessions.create({
        mode: "setup",
        locale: "pt-BR",
        customer: row.stripe_customer_id,
        payment_method_types: ["card"],
        metadata: { type: "escola_cartao", user_id: user.id },
        success_url: `${origin}/aluno/conta?pagamento={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/aluno/conta`,
      });
      return NextResponse.json({ url: s.url });
    } else return no("Ação inválida");
    return NextResponse.json({ plan: planOf(await getSub(user.id)) });
  } catch (e) {
    console.error("escola assinatura:", e);
    return no("Não foi possível concluir. Tente de novo.", 500);
  }
}
