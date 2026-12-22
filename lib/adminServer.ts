import { supabaseAdmin } from "@/lib/supabase/admin";
import { ADMIN_EMAILS } from "@/lib/admin";

/** Confere no servidor se o token é do admin (papel "admin" OU e-mail da Redação). */
export async function requireAdmin(req: Request) {
  const token = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return null;
  if (data.user.email && ADMIN_EMAILS.includes(data.user.email.toLowerCase())) return data.user;
  const { data: prof } = await supabaseAdmin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return prof?.role === "admin" ? data.user : null;
}

/** Confere se o token é de alguém logado. */
export async function requireUser(req: Request) {
  const token = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

export const SETUP_HINT =
  "Falta rodar no SQL Editor do Supabase os scripts supabase/migrations/0032_colunistas_avisos_cursos.sql e 0033_cursos_capas.sql.";

/** Erro de tabela/bucket ainda não criados no banco. */
export const isSetupMissing = (msg?: string) =>
  !!msg && /(does not exist|schema cache|not find|Bucket not found|not_found)/i.test(msg);
