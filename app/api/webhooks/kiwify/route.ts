import { createHmac, randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resend } from "@/lib/resend";
import { safeEqual } from "@/lib/safeCompare";

export const runtime = "nodejs";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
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

    const existe = await supabaseAdmin.from("magazine_orders").select("id").eq("order_id", orderId).maybeSingle();
    if (existe.data) return NextResponse.json({ success: true, duplicated: true });

    const token = randomUUID();
    const { error } = await supabaseAdmin.from("magazine_orders").insert({
      order_id: orderId,
      product_id: body?.Product?.product_id || null,
      nome,
      email,
      telefone: text(body?.Customer?.mobile || body?.customer_phone, 40),
      plano: produto,
      token,
      status: "novo",
    });
    if (error) throw new Error(error.message);

    const url = `https://www.monatiza.com/editorial/revista/formulario/${token}`;
    try {
      await resend.emails.send({
        from: "Revista Empreende Brazil <revista@monatiza.com>",
        to: email,
        subject: "Preencha seu formulário da Revista Empreende Brazil",
        html: `
          <div style="font-family: Arial; padding: 30px;">
            <h2>Olá ${esc(nome)}</h2>
            <p>Recebemos sua inscrição na Revista Empreende Brazil.</p>
            <p>Para iniciarmos a produção da sua matéria, preencha o formulário abaixo:</p>
            <p style="margin-top:30px">
              <a href="${url}" style="background:#000;color:#fff;padding:14px 24px;border-radius:8px;text-decoration:none;display:inline-block;">Preencher Formulário</a>
            </p>
            <p>Caso o botão não funcione:</p>
            <p>${url}</p>
            <br />
            <p>Equipe Empreende Brazil</p>
          </div>`,
      });
    } catch (e) {
      console.error("webhook kiwify: e-mail não enviado", e instanceof Error ? e.message : e);
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("webhook kiwify:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Erro ao processar o pedido" }, { status: 500 });
  }
}
