import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { CAPA_PATH, CAPA_PRICE, CAPA_PRODUCT, CAPA_TYPE } from "@/lib/capa";

export const runtime = "nodejs";

const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

/**
 * Abre o pagamento da capa da Revista Empreende. Sem payment_method_types: a
 * Stripe mostra as formas ligadas no painel dela (cartão, Pix, boleto).
 */
export async function POST(req: Request) {
  try {
    const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const metadata: Record<string, string> = { type: CAPA_TYPE };
    for (const k of UTM) if (typeof body[k] === "string" && body[k]) metadata[k] = (body[k] as string).slice(0, 200);

    const origin = new URL(req.url).origin;
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      locale: "pt-BR",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "brl",
            unit_amount: CAPA_PRICE * 100,
            product_data: { name: `Capa e matéria na ${CAPA_PRODUCT}`, description: "Participação em uma edição. Pagamento único." },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      metadata,
      payment_intent_data: { metadata },
      success_url: `${origin}${CAPA_PATH}/obrigado?sessao={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${CAPA_PATH}#participar`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("checkout da capa:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Não foi possível abrir o pagamento. Tente de novo ou fale conosco no WhatsApp." }, { status: 500 });
  }
}
