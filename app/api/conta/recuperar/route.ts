import { createHash, randomBytes } from "crypto";
import { after, NextResponse } from "next/server";
import { RECOVER_AREAS, RECOVER_MINUTES, type RecoverArea } from "@/lib/recover";
import { resend } from "@/lib/resend";
import { SITE_URL } from "@/lib/seo";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function send(email: string, area: RecoverArea) {
  // só para descobrir de quem é o e-mail; o link do Supabase não é usado
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
  const uid = data?.user?.id;
  if (error || !uid) {
    if (error && error.status !== 404 && error.code !== "user_not_found") console.error("recuperar senha: busca", error.message);
    return;
  }

  // um e-mail por minuto para cada conta
  const { data: last } = await supabaseAdmin.from("account_codes").select("expires_at").eq("user_id", uid).eq("purpose", "recuperar").maybeSingle();
  const valid = RECOVER_MINUTES * 60_000;
  if (last && new Date(last.expires_at).getTime() - valid > Date.now() - 60_000) return;

  const token = randomBytes(32).toString("base64url");
  const { error: saveErr } = await supabaseAdmin.from("account_codes").upsert(
    // no banco fica só o resumo do token: quem ler a tabela não consegue usar o link
    { user_id: uid, purpose: "recuperar", code: createHash("sha256").update(token).digest("hex"), expires_at: new Date(Date.now() + valid).toISOString(), attempts: 0 },
    { onConflict: "user_id,purpose" }
  );
  if (saveErr) return console.error("recuperar senha: gravar", saveErr.message);

  const url = `${SITE_URL}${RECOVER_AREAS[area].page}#t=${token}`;
  const { error: mailErr } = await resend.emails.send({
    from: "Monatiza <contato@monatiza.com>",
    to: email,
    subject: "Crie uma nova senha na Monatiza",
    html: `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
        <h2 style="margin:0 0 8px">Criar nova senha</h2>
        <p style="color:#555;margin:0 0 20px">Recebemos um pedido para trocar a senha da sua conta na Monatiza.</p>
        <a href="${url}" style="display:inline-block;background:#0b0b0c;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:12px 22px">Criar nova senha</a>
        <p style="color:#555;font-size:13px;margin:20px 0 0">Se o botão não abrir, copie este endereço:<br><span style="word-break:break-all">${url}</span></p>
        <p style="color:#888;font-size:13px;margin:16px 0 0">O link vale por 1 hora e só funciona uma vez. Se você não pediu, ignore este e-mail: sua senha continua a mesma.</p>
      </div>`,
  });
  if (mailErr) console.error("recuperar senha: e-mail", mailErr.message);
}

// Pede o link. A resposta é sempre igual, para não revelar quem tem conta.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { email?: unknown; area?: unknown };
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(email)) return NextResponse.json({ error: "Digite um e-mail válido." }, { status: 400 });
  const area: RecoverArea = typeof b.area === "string" && Object.hasOwn(RECOVER_AREAS, b.area) ? (b.area as RecoverArea) : "app";
  after(() => send(email, area).catch((e) => console.error("recuperar senha:", e instanceof Error ? e.message : e)));
  return NextResponse.json({ ok: true });
}
