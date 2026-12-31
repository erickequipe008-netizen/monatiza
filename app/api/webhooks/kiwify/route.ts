import { createHmac } from "crypto";
import { NextResponse } from "next/server";
import { openMagazineOrder } from "@/lib/magazineOrder";
import { safeEqual } from "@/lib/safeCompare";

export const runtime = "nodejs";

const text = (v: unknown, max = 200) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");

/**
 * Pedido da Revista Empreende Brazil vindo da Kiwify. Só aceita avisos assinados:
 * a Kiwify manda ?signature= (HMAC-SHA1 do corpo) usando o token do webhook,
 * que fica em KIWIFY_WEBHOOK_TOKEN.
 */
export async function POST(req: Request) {
  const secret = process.env.KIWIFY_WEBHOOK_TOKEN;
  if (!secret) {
    console.error("webhook kiwify: falta KIWIFY_WEBHOOK_TOKEN");
    return NextResponse.json({ error: "Webhook não configurado" }, { status: 503 });
  }

  const raw = await req.text();
  const signature = new URL(req.url).searchParams.get("signature");
  if (!safeEqual(signature, createHmac("sha1", secret).update(raw).digest("hex")))
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });

  try {
    const body = JSON.parse(raw);
    const produto = text(body?.Product?.product_name || body?.product_name);
    if (produto !== "Revista Empreende Brazil") return NextResponse.json({ success: true, ignored: true });

    // Pix ou boleto gerado, recusa e reembolso não abrem pedido de revista
    if (body?.order_status && body.order_status !== "paid") return NextResponse.json({ success: true, ignored: true });

    const orderId = text(body?.order_id || body?.order_ref);
    const nome = text(body?.Customer?.full_name || body?.customer_name);
    const email = text(body?.Customer?.email || body?.customer_email);
    if (!orderId || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Pedido incompleto" }, { status: 400 });

    const { created } = await openMagazineOrder({
      origem: "Kiwify",
      orderId,
      productId: body?.Product?.product_id,
      nome,
      email,
      telefone: text(body?.Customer?.mobile || body?.customer_phone, 40),
      plano: produto,
    });
    if (!created) return NextResponse.json({ success: true, duplicated: true });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("webhook kiwify:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Erro ao processar o pedido" }, { status: 500 });
  }
}
