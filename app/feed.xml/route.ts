import { createClient } from "@supabase/supabase-js";
import { SITE_URL, SITE_NAME, escapeXml, plainText, toISO } from "@/lib/seo";

// RSS das últimas matérias — usado no Google News Publisher Center (seções da
// publicação), em leitores de RSS e agregadores. Atualiza a cada 10 minutos.
export const revalidate = 600;

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  type Row = {
    slug: string | null;
    title: string | null;
    description: string | null;
    excerpt: string | null;
    image_url: string | null;
    category: string | null;
    created_at: string | null;
    journalist_name: string | null;
    author: string | null;
  };
  let rows: Row[] = [];
  if (url && key) {
    const { data } = await createClient(url, key)
      .from("articles")
      .select("slug, title, description, excerpt, image_url, category, created_at, journalist_name, author")
      .eq("status", "publicado")
      .order("created_at", { ascending: false })
      .limit(50);
    rows = (data as Row[]) || [];
  }

  const byline = (r: Row) => {
    const n = r.journalist_name || r.author || "";
    return n && !n.includes("@") ? n : "Redação Monatiza";
  };

  const items = rows
    .filter((r) => r.slug && r.title)
    .map((r) => {
      const link = `${SITE_URL}/noticia/${r.slug}`;
      const desc = plainText(r.description) || plainText(r.excerpt) || "";
      return `
    <item>
      <title>${escapeXml(r.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${new Date(toISO(r.created_at)).toUTCString()}</pubDate>
      <dc:creator>${escapeXml(byline(r))}</dc:creator>${r.category ? `\n      <category>${escapeXml(r.category)}</category>` : ""}
      <description>${escapeXml(desc)}</description>${
        r.image_url ? `\n      <media:content url="${escapeXml(r.image_url)}" medium="image" />` : ""
      }
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${SITE_NAME} — Notícias, IA, Negócios e Tecnologia</title>
    <link>${SITE_URL}</link>
    <description>Notícias sobre inteligência artificial, negócios, tecnologia, startups e economia.</description>
    <language>pt-BR</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=1200",
    },
  });
}
