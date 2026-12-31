import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { openMagazineOrder } from "@/lib/magazineOrder";
import { CAPA_PRODUCT, CAPA_TYPE } from "@/lib/capa";

/** Pagamento da capa confirmado: abre o pedido e devolve o token do formulário. */
export async function fulfillCapaSession(s: Stripe.Checkout.Session): Promise<string | null> {
  if (s.metadata?.type !== CAPA_TYPE || s.payment_status !== "paid") return null;
  const c = s.customer_details;
  if (!c?.email) throw new Error("compra da capa sem e-mail");
  const { token } = await openMagazineOrder({
    origem: "Stripe",
    valor: (s.amount_total ?? 0) / 100,
    orderId: s.id,
    nome: c.name ?? "",
    email: c.email,
    telefone: c.phone ?? "",
    plano: CAPA_PRODUCT,
  });
  return token;
}

/**
 * Formas de pagamento ligadas na conta Stripe, para a página só prometer o que
 * o pagamento realmente mostra. Sem resposta da Stripe em 4s, cita só o cartão:
 * a consulta roda no build e não pode segurar o deploy do portal.
 */
export async function paymentMethodsText(): Promise<string> {
  try {
    const { data } = await getStripe().paymentMethodConfigurations.list({ limit: 100 }, { timeout: 4000, maxNetworkRetries: 0 });
    const cfg = data.find((c) => c.is_default && c.active && !c.application);
    const on = (m?: { available: boolean; display_preference: { value: string } }) => !!m?.available && m.display_preference.value === "on";
    const names = ["cartão de crédito", ...(on(cfg?.pix) ? ["Pix"] : []), ...(on(cfg?.boleto) ? ["boleto"] : [])];
    return names.length > 1 ? `${names.slice(0, -1).join(", ")} ou ${names[names.length - 1]}` : names[0];
  } catch (e) {
    console.error("capa: formas de pagamento", e instanceof Error ? e.message : e);
    return "cartão de crédito";
  }
}
