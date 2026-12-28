import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createSubscriptionCheckout, getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/adminServer";
import { audienceOf, canOpen, getAccess, planOf, subIsActive } from "@/lib/schoolServer";
import { SCHOOL_NAME, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";

export const runtime = "nodejs";

const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Abre o pagamento: plano mensal (cartão ou Pix Automático, renova; dias grátis na primeira vez), anual ou curso avulso (cartão ou Pix, uma vez).
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return no("Entre na sua conta para continuar.", 401);
  const b = (await req.json().catch(() => ({}))) as { plan?: string; course_id?: number };

  try {
    // garante a linha do aluno ANTES de cobrar: sem o banco pronto, não abre pagamento
    const { error: rowErr } = await supabaseAdmin
      .from("student_subscriptions")
      .upsert({ user_id: user.id, status: "pending" }, { onConflict: "user_id", ignoreDuplicates: true });
    const { error: payErr } = await supabaseAdmin.from("student_payments").select("id").limit(1);
    if (rowErr || payErr) {
      console.error("escola checkout:", rowErr?.message || payErr?.message);
      return no("As matrículas ainda não estão abertas.", 503);
    }

    const access = await getAccess(user.id);
    const sub = access.sub;
    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "https://www.monatiza.com";
    const who: Partial<Stripe.Checkout.SessionCreateParams> = sub?.stripe_customer_id
      ? { customer: sub.stripe_customer_id }
      : { customer_email: user.email ?? undefined };
    const stripe = getStripe();

    if (b.plan === "mensal") {
      if (subIsActive(sub)) return no("Você já tem um plano ativo.", 409);
      if (sub?.status === "past_due") return no("Seu plano está com pagamento pendente. Cadastre um cartão em Minha conta.", 409);
      const metadata = { type: "escola_mensal", user_id: user.id };
      const s = await createSubscriptionCheckout({
        ...who,
        mode: "subscription",
        locale: "pt-BR",
        payment_method_types: ["card", "pix"],
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "brl",
              unit_amount: SCHOOL_PLANS.mensal.charge,
              recurring: { interval: "month" },
              product_data: { name: `${SCHOOL_NAME}: plano mensal` },
            },
          },
        ],
        client_reference_id: user.id,
        metadata,
        // cartão ou autorização do Pix obrigatória mesmo nos dias grátis: a cobrança sai sozinha quando eles acabam
        payment_method_collection: "always",
        subscription_data: { metadata, ...(planOf(sub).canTrial ? { trial_period_days: TRIAL_DAYS } : {}) },
        success_url: `${origin}/aluno?pagamento={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/aluno/assinar?plano=mensal`,
      }, SCHOOL_PLANS.mensal.charge, "monthly");
      return NextResponse.json({ url: s.url });
    }

    // pagamento único
    let amount: number;
    let name: string;
    let metadata: Record<string, string>;
    let back: string;
    if (b.plan === "anual") {
      amount = SCHOOL_PLANS.anual.charge;
      name = `${SCHOOL_NAME}: plano anual (12 meses)`;
      metadata = { type: "escola_anual", user_id: user.id };
      back = "/aluno/assinar?plano=anual";
    } else if (Number(b.course_id)) {
      const { data } = await supabaseAdmin.from("courses").select("*").eq("id", Number(b.course_id)).maybeSingle();
      const c = data as Record<string, unknown> | null;
      if (!c || c.published === false || audienceOf(c) === "colunistas" || !c.price_cents) return no("Este curso não está à venda.", 404);
      if (canOpen(c, access)) return no("Você já tem acesso a este curso.", 409);
      amount = c.price_cents as number;
      name = c.title as string;
      metadata = { type: "escola_curso", user_id: user.id, course_id: String(c.id), title: name.slice(0, 160) };
      back = `/aluno/curso/${c.id}`;
    } else return no("Escolha um plano ou um curso.");

    const params: Stripe.Checkout.SessionCreateParams = {
      ...who,
      ...(sub?.stripe_customer_id ? {} : { customer_creation: "always" as const }),
      mode: "payment",
      locale: "pt-BR",
      line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: amount, product_data: { name } } }],
      client_reference_id: user.id,
      metadata,
      success_url: `${origin}/aluno?pagamento={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${back}`,
    };
    let s: Stripe.Checkout.Session;
    try {
      s = await stripe.checkout.sessions.create({ ...params, payment_method_types: ["card", "pix"] });
    } catch (e) {
      // Pix desligado na conta Stripe: segue só com cartão
      if (!/pix/i.test(e instanceof Error ? e.message : "")) throw e;
      console.error("escola checkout: Pix não está ativo na Stripe");
      s = await stripe.checkout.sessions.create({ ...params, payment_method_types: ["card"] });
    }
    return NextResponse.json({ url: s.url });
  } catch (e) {
    console.error("escola checkout:", e);
    return no("Não foi possível abrir o pagamento. Tente de novo.", 500);
  }
}
