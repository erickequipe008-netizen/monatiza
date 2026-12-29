import { cache } from "react";
import { createClient } from "@supabase/supabase-js";

/**
 * Editorias com poucas matérias publicadas ficam fora do menu e da capa
 * (as URLs continuam funcionando). Limite configurável por
 * NEXT_PUBLIC_MIN_CATEGORY_ARTICLES (padrão 8).
 */
export const MIN_CATEGORY_ARTICLES = Number(process.env.NEXT_PUBLIC_MIN_CATEGORY_ARTICLES || 8);

/** Rota da editoria → filtro usado pela própria página (mesmo critério). */
export const EDITORIAL_FILTERS: Record<string, string> = {
  "/negocios": "%Negócios%",
  "/ia": "%IA%",
  "/mercado": "%Mercado%",
  "/brasil": "%Brasil%",
  "/politica": "%Política%",
  "/tech": "%Tecnologia%",
  "/empreende": "%Empreende%",
  "/startups": "%Startups%",
  "/carreira": "%Carreira%",
  "/saude": "%Saúde%",
  "/agro": "%Agro%",
  "/mundo": "%Mundo%",
};

/** Rotas de editoria a esconder (menos matérias publicadas que o limite). Em caso de erro, não esconde nada. */
export async function hiddenEditorias(): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const supabase = createClient(url, key);
  const results = await Promise.all(
    Object.entries(EDITORIAL_FILTERS).map(async ([href, filter]) => {
      const { count, error } = await supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "publicado")
        .ilike("category", filter);
      return error || count === null ? null : count < MIN_CATEGORY_ARTICLES ? href : null;
    })
  );
  return results.filter((h): h is string => !!h);
}

/** Editoria com poucas matérias (mesmo limite do menu): fora do Google e sem AdSense. */
export const isSmallEditoria = cache(async (href: string): Promise<boolean> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const filter = EDITORIAL_FILTERS[href];
  if (!url || !key || !filter) return false;
  const { count, error } = await createClient(url, key)
    .from("articles")
    .select("id", { count: "exact", head: true })
    .eq("status", "publicado")
    .ilike("category", filter);
  return !error && count !== null && count < MIN_CATEGORY_ARTICLES;
});
