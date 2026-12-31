import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PHOTO_BUCKET, PHOTO_EXT, PHOTO_MAX } from "@/lib/magazinePhotos";

export const runtime = "nodejs";

// Libera o envio de uma foto do formulário. O arquivo vai direto do navegador para o
// bucket privado, que confere tamanho e tipo; aqui só entra quem tem o token do pedido.
export async function POST(req: Request) {
  const no = (error: string, status: number) => NextResponse.json({ error }, { status });
  try {
    const { token, type } = ((await req.json().catch(() => null)) ?? {}) as { token?: unknown; type?: unknown };
    if (typeof token !== "string" || token.length < 20) return no("Pedido não encontrado", 404);
    if (typeof type !== "string" || !Object.hasOwn(PHOTO_EXT, type)) return no("Use uma foto JPG, PNG, WEBP ou HEIC.", 400);

    const { data: order } = await supabaseAdmin.from("magazine_orders").select("id").eq("token", token).maybeSingle();
    if (!order) return no("Pedido não encontrado", 404);

    const bucket = supabaseAdmin.storage.from(PHOTO_BUCKET);
    const { data: sent, error: listError } = await bucket.list(order.id);
    if (listError) throw listError;
    if (sent.length >= PHOTO_MAX) return no(`Você já enviou ${PHOTO_MAX} fotos, que é o limite do pedido.`, 409);

    const { data, error } = await bucket.createSignedUploadUrl(`${order.id}/${randomUUID()}.${PHOTO_EXT[type]}`);
    if (error) throw error;
    return NextResponse.json({ path: data.path, token: data.token });
  } catch (e) {
    console.error("foto da revista:", e instanceof Error ? e.message : e);
    return no("Não foi possível enviar a foto. Tente de novo.", 500);
  }
}
