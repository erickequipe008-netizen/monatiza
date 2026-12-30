import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resend } from "@/lib/resend";
import { SITE_URL } from "@/lib/seo";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type NewOrder = { orderId: string; productId?: string | null; nome: string; email: string; telefone: string; plano: string };

export const formUrl = (token: string) => `${SITE_URL}/editorial/revista/formulario/${token}`;

/**
 * Abre o pedido no painel da revista e manda ao cliente o link do formulário.
 * O mesmo pedido pode chegar duas vezes (webhook e volta do pagamento): só a
 * primeira grava e envia o e-mail (order_id é único no banco).
 */
export async function openMagazineOrder(o: NewOrder): Promise<{ token: string; created: boolean }> {
  const token = randomUUID();
  const { error } = await supabaseAdmin.from("magazine_orders").insert({
    order_id: o.orderId,
    product_id: o.productId ?? null,
    nome: o.nome,
    email: o.email,
    telefone: o.telefone,
    plano: o.plano,
    token,
    status: "novo",
  });

  if (error) {
    if (error.code !== "23505") throw new Error(error.message);
    const { data, error: readError } = await supabaseAdmin.from("magazine_orders").select("token").eq("order_id", o.orderId).single();
    if (readError) throw new Error(readError.message);
    return { token: data.token as string, created: false };
  }

  const url = formUrl(token);
  try {
    const { error: mailError } = await resend.emails.send({
      from: "Revista Empreende Brazil <revista@monatiza.com>",
      to: o.email,
      subject: "Preencha seu formulário da Revista Empreende Brazil",
      html: `
          <div style="font-family: Arial; padding: 30px;">
            <h2>Olá ${esc(o.nome)}</h2>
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
    if (mailError) console.error("pedido da revista: e-mail não enviado", mailError.message);
  } catch (e) {
    console.error("pedido da revista: e-mail não enviado", e instanceof Error ? e.message : e);
  }
  return { token, created: true };
}
