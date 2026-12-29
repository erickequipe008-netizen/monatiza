import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

// Conta(s) do painel central. Mesma regra que o AdminShell sempre usou:
// papel "admin" no perfil OU um destes e-mails.
export const ADMIN_EMAILS = ["erickequipe008@gmail.com"];

export const ADMIN_HOME = "/admin/dashboard";

/** True se o usuário logado é administrador do painel central. */
export async function isAdminUser(user: Pick<User, "id" | "email"> | null | undefined): Promise<boolean> {
  if (!user) return false;
  if (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase())) return true;
  const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return prof?.role === "admin";
}

/**
 * Grava o cookie que o proxy (proxy.ts) exige para abrir /admin.
 * Antes ele só era criado no login com senha e sumia ao fechar o navegador,
 * então no celular a sessão continuava ativa mas /admin voltava para o login.
 * É só um sinal, sem nada secreto dentro: a autorização real é feita no
 * AdminShell, nas rotas /api/admin e nas regras do banco.
 */
export function rememberAdminAccess() {
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `sb-access-token=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax${secure}`;
}
