import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Cliente Stripe "preguiçoso": só instancia quando há STRIPE_SECRET_KEY.
 * Assim o build não quebra enquanto a chave ainda não foi configurada.
 */
export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY não configurada");
    client = new Stripe(key);
  }
  return client;
}

/**
 * Checkout de assinatura com Pix Automático: o cliente autoriza a cobrança uma
 * vez no app do banco, só até o valor do plano, e o Stripe debita a cada período.
 * Pix indisponível na conta Stripe: abre o mesmo pagamento sem ele.
 */
export async function createSubscriptionCheckout(
  params: Stripe.Checkout.SessionCreateParams,
  amount: number,
  schedule: "monthly" | "yearly"
): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  try {
    return await stripe.checkout.sessions.create({
      ...params,
      payment_method_options: { pix: { mandate_options: { amount, payment_schedule: schedule } } },
    });
  } catch (e) {
    if (!/pix/i.test(e instanceof Error ? e.message : "")) throw e;
    console.error("checkout: Pix Automático indisponível na Stripe");
    const types = params.payment_method_types?.filter((t) => t !== "pix");
    return stripe.checkout.sessions.create({ ...params, ...(types ? { payment_method_types: types } : {}) });
  }
}
