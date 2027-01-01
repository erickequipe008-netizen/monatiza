import { createClient } from "@supabase/supabase-js";
import { listPublishedMagazines } from "@/lib/magazines";

export type BioCover = { slug: string; name: string; edition: string; image: string };
export type BioNews = { slug: string; title: string };

/** "Edição 134 -Tuany Barentin" → edição "Edição 134", nome "Tuany Barentin". */
function split(raw: string) {
  const title = raw.normalize("NFC").trim(); // há títulos com o acento gravado separado da letra
  const m = title.match(/^(edição\s+\S+)\s*[-–—]\s*(.+)$/i);
  const name = m ? m[2].trim() : title;
  return { edition: m?.[1] ?? "", name: name === name.toUpperCase() ? name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : name };
}

/** Edições publicadas na loja, mais novas primeiro. A mesma edição cadastrada duas vezes aparece uma só. */
export async function bioCovers(): Promise<BioCover[]> {
  const seen = new Set<string>();
  return (await listPublishedMagazines()).flatMap((m) => {
    const { edition, name } = split(m.title);
    const key = `${edition}|${name}`.toLowerCase();
    if (!m.cover_url || seen.has(key)) return [];
    seen.add(key);
    return [{ slug: m.slug, name, edition, image: m.cover_url }];
  });
}

/** Últimas manchetes do portal. */
export async function bioNews(): Promise<BioNews[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const { data } = await createClient(url, key)
    .from("articles")
    .select("slug, title")
    .eq("status", "publicado")
    .order("created_at", { ascending: false })
    .limit(5);
  return ((data ?? []) as BioNews[]).filter((a) => a.slug && a.title);
}
