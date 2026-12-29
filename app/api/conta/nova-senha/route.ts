import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { MIN_PASSWORD } from "@/lib/recover";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const no = (error: string, status: number, expired = false) => NextResponse.json({ error, expired }, { status });

// Troca a senha com o link do e-mail. O link vale uma vez só.
export async function POST(req: Request) {
  const { token, password } = (await req.json().catch(() => ({}))) as { token?: unknown; password?: unknown };
  if (typeof token !== "string" || !/^[\w-]{43}$/.test(token)) return no("Este link não é válido. Peça um novo.", 400, true);
  if (typeof password !== "string" || password.length < MIN_PASSWORD || password.length > 72) return no(`A senha precisa de ${MIN_PASSWORD} a 72 caracteres.`, 400);

  // apaga ao ler: duas tentativas ao mesmo tempo não usam o mesmo link
  const { data: row, error } = await supabaseAdmin
    .from("account_codes")
    .delete()
    .eq("purpose", "recuperar")
    .eq("code", createHash("sha256").update(token).digest("hex"))
    .select("user_id, code, expires_at")
    .maybeSingle();
  if (error) return no("Não foi possível salvar. Tente de novo.", 500);
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return no("Este link já foi usado ou venceu. Peça um novo.", 400, true);

  const { data, error: upErr } = await supabaseAdmin.auth.admin.updateUserById(row.user_id, { password });
  if (upErr) {
    // a senha foi recusada: devolve o link para a pessoa tentar outra
    await supabaseAdmin.from("account_codes").insert({ user_id: row.user_id, purpose: "recuperar", code: row.code, expires_at: row.expires_at, attempts: 0 });
    return no(/weak|pwned|leaked|should/i.test(upErr.message) ? "Esta senha é fácil de adivinhar. Escolha outra." : "Não foi possível salvar. Tente outra senha.", 400);
  }
  return NextResponse.json({ ok: true, email: data.user.email });
}
