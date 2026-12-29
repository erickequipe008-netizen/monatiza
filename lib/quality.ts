import { createClient } from "@supabase/supabase-js";

/**
 * Matéria curta ou vazia: continua no ar para o leitor, mas fica fora do
 * Google (noindex e sitemaps) e sem AdSense. Ao completar o texto, volta sozinha.
 */
export const MIN_ARTICLE_WORDS = 300;

export function countWords(html?: string | null): number {
  const text = String(html ?? "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>|&nbsp;/g, " ")
    .trim();
  return text ? text.split(/\s+/).length : 0;
}

/** `openHtml`: o que o visitante sem assinatura consegue ler. */
export const isThin = (openHtml?: string | null) => countWords(openHtml) < MIN_ARTICLE_WORDS;

/**
 * Slugs publicados que ficam fora dos sitemaps. Só no servidor: lê o corpo com
 * a chave de serviço e devolve apenas os slugs. Em caso de erro, não tira nada.
 */
export async function thinSlugs(since?: string): Promise<Set<string>> {
  const thin = new Set<string>();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return thin;
  const db = createClient(url, key, { auth: { persistSession: false } });
  const PAGE = 200;
  for (let from = 0; ; from += PAGE) {
    let q = db.from("articles").select("slug, content, is_premium").eq("status", "publicado");
    if (since) q = q.gte("created_at", since);
    const { data, error } = await q.order("id").range(from, from + PAGE - 1);
    if (error || !data) return new Set();
    // exclusiva para assinante: o visitante só lê a prévia
    for (const a of data) if (a.slug && (a.is_premium || isThin(a.content))) thin.add(a.slug);
    if (data.length < PAGE) return thin;
  }
}
