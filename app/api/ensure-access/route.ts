import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// App gratuito: registra a conta com o plano "free". Não mexe em quem já tem
// registro (pagante, em atraso ou cancelado) e não libera nada pago.
export async function POST(req: Request) {
  try {
    const token = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
    if (!token) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData.user) return NextResponse.json({ error: "Sessão inválida" }, { status: 401 });
    const user = userData.user;

    const { error } = await supabaseAdmin.from("subscribers").upsert(
      { id: user.id, email: user.email, name: (user.user_metadata?.name as string | undefined) ?? null, plan: "free", status: "active" },
      { onConflict: "id", ignoreDuplicates: true }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erro ao liberar acesso";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
