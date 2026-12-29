import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { extractMeta, withMeta } from "@/lib/youtube";
import { sanitizeSubmission } from "@/lib/sanitizeServer";
import { columnistPlanStatus } from "@/lib/columnistAccess";

export const runtime = "nodejs";

function slugify(t: string) {
  const base = t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${base}-${Date.now().toString(36)}`;
}

// Envio de artigo BrandVoice pelo jornalista: consome 1 crédito e entra "em_analise".
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, string | boolean | undefined>;
    const { title, description, content, category, image_url, is_premium, sources, photo_credit } = body as {
      sources?: { name?: string; url?: string }[];
      photo_credit?: string | null;
      title?: string;
      description?: string;
      content?: string;
      category?: string;
      image_url?: string;
      is_premium?: boolean;
    };

    if (typeof title !== "string" || typeof content !== "string" || !title.trim() || !sanitizeSubmission(extractMeta(content).html).trim()) {
      return NextResponse.json({ error: "Título e conteúdo são obrigatórios." }, { status: 400 });
    }

    const token = (req.headers.get("authorization") || "").replace("Bearer ", "").trim();
    if (!token) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData.user) return NextResponse.json({ error: "Sessão inválida" }, { status: 401 });
    const user = userData.user;

    // Plano de colunista precisa estar ativo (sem plano iniciado vale só a regra dos créditos)
    const plan = await columnistPlanStatus(user.id);
    if (plan === "pending" || plan === "past_due" || plan === "canceled") {
      const msg =
        plan === "pending"
          ? "Conclua o pagamento do seu plano de colunista para publicar."
          : plan === "past_due"
            ? "Sua assinatura está com pagamento pendente. Regularize para voltar a publicar."
            : "Sua assinatura foi cancelada. Assine um plano para voltar a publicar.";
      return NextResponse.json({ error: msg }, { status: 402 });
    }

    // consome 1 crédito de forma atômica
    const { data: ok, error: rpcErr } = await supabaseAdmin.rpc("use_journalist_credit", {
      p_journalist: user.id,
    });
    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 500 });
    if (!ok) {
      return NextResponse.json(
        { error: "Você não possui créditos disponíveis. Adquira um novo crédito para publicar um artigo." },
        { status: 402 }
      );
    }

    const meta = (user.user_metadata ?? {}) as { display_name?: string; name?: string };
    const journalistName = meta.display_name || meta.name || "Colunista";

    // Colunista pode mandar só o crédito da imagem; vídeo do YouTube é exclusivo do admin.
    // O texto é limpo aqui também: a limpeza do editor roda no navegador e pode ser pulada.
    const { credit, html } = extractMeta(content);
    const clean = sanitizeSubmission(html);
    const safeContent = withMeta(clean, { credit });

    const base = {
      title,
      description: description ?? null,
      content: safeContent,
      category: category || "Negócios",
      image_url: typeof image_url === "string" && /^https:\/\/[^\s"'<>]+$/.test(image_url) ? image_url : null,
      slug: slugify(title),
      author: journalistName,
      journalist_name: journalistName,
      author_id: user.id,
      status: "em_analise",
      credit_used: true,
      is_premium: is_premium === true,
    };
    const fontes = (Array.isArray(sources) ? sources : [])
      .filter((f) => typeof f?.name === "string" && f.name.trim())
      .slice(0, 30)
      .map((f) => ({ name: f.name!.trim().slice(0, 160), ...(/^https?:\/\//i.test(f.url || "") ? { url: f.url!.slice(0, 500) } : {}) }));
    let { error: insErr } = await supabaseAdmin
      .from("articles")
      .insert({ ...base, sources: fontes, photo_credit: (photo_credit || "").toString().trim().slice(0, 200) || null });
    // colunas novas ainda não criadas no banco (script 0036): grava sem elas
    if (insErr && /(sources|photo_credit)/.test(insErr.message)) ({ error: insErr } = await supabaseAdmin.from("articles").insert(base));

    if (insErr) {
      // estorna o crédito se o artigo não foi salvo
      await supabaseAdmin.rpc("add_journalist_credits", { p_journalist: user.id, p_credits: 1 });
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erro ao enviar a publicação";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
