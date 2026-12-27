import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { getSub } from "@/lib/schoolServer";

export const runtime = "nodejs";

// Exclui a conta do próprio usuário (verifica o token) e limpa os dados.
export async function POST(req: Request) {
  const token = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
  if (!token) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ error: "Sessão inválida" }, { status: 401 });
  const uid = data.user.id;

  // Plano mensal da Escola: encerra a cobrança antes de apagar a conta.
  const sub = await getSub(uid);
  if (sub?.stripe_subscription_id && sub.status !== "canceled") {
    try {
      await getStripe().subscriptions.cancel(sub.stripe_subscription_id);
    } catch (e) {
      // já não existe na Stripe: nada a cancelar
      if ((e as { code?: string }).code !== "resource_missing") {
        console.error("excluir conta: cancelar plano da Escola", e);
        return NextResponse.json({ error: "Não foi possível cancelar seu plano da Escola de Negócios. Tente de novo." }, { status: 500 });
      }
    }
  }

  // Conteúdo sem cascade automático (posts.user_id não tem FK).
  for (const table of ["posts", "reels"]) {
    try {
      await supabaseAdmin.from(table).delete().eq("user_id", uid);
    } catch {
      /* segue */
    }
  }

  // Apaga o usuário — cascade: community_profiles, follows, direct_messages,
  // notifications, user_events, subscribers, etc.
  const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(uid);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
