import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resend } from "@/lib/resend";
import { SITE_URL } from "@/lib/seo";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Quem recebe os avisos de venda e de formulário. */
const TEAM_EMAIL = "contato@monatiza.com";
const FROM = "Revista Empreende Brazil <revista@monatiza.com>";

type NewOrder = { origem: "Stripe" | "Kiwify"; valor?: number; orderId: string; productId?: string | null; nome: string; email: string; telefone: string; plano: string };

export const formUrl = (token: string) => `${SITE_URL}/editorial/revista/formulario/${token}`;

/** Aviso interno. Nunca lança: o pedido já está salvo e não depende do e-mail. */
export async function notifyTeam(subject: string, rows: [string, string | number | null | undefined][], link: string, replyTo?: string) {
  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: TEAM_EMAIL,
      ...(replyTo ? { replyTo } : {}),
      subject: subject.replace(/\s+/g, " ").slice(0, 200),
      html: `
          <div style="font-family: Arial; padding: 24px; color: #111;">
            <h2 style="margin:0 0 16px">${esc(subject)}</h2>
            ${rows
              .filter(([, v]) => v)
              .map(([k, v]) => `<p style="margin:0 0 8px"><b>${esc(k)}:</b> ${esc(String(v))}</p>`)
              .join("")}
            <p style="margin:24px 0 0"><a href="${link}" style="background:#000;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block;">Abrir no painel</a></p>
          </div>`,
    });
    if (error) console.error("aviso da revista:", error.message);
  } catch (e) {
    console.error("aviso da revista:", e instanceof Error ? e.message : e);
  }
}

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
  let mailed = false;
  try {
    const { error: mailError } = await resend.emails.send({
      from: FROM,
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
    else mailed = true;
  } catch (e) {
    console.error("pedido da revista: e-mail não enviado", e instanceof Error ? e.message : e);
  }

  await notifyTeam(
    `Nova venda da revista: ${o.nome || o.email}`,
    [
      ["Nome", o.nome],
      ["E-mail", o.email],
      ["Telefone", o.telefone],
      ["Valor", o.valor ? o.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : null],
      ["Pagamento", o.origem],
      ["Formulário", mailed ? "link enviado ao cliente por e-mail" : "o e-mail ao cliente FALHOU, envie o link abaixo pelo WhatsApp"],
      ["Link do formulário", url],
    ],
    `${SITE_URL}/editorial/revista`,
    o.email
  );
  return { token, created: true };
}
