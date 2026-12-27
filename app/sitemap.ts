import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL, absoluteUrl, toISO } from "@/lib/seo";
import { ALL_AUTHOR_SLUGS } from "@/lib/authors";

export const revalidate = 3600;

// Páginas fixas / editorias do portal.
const STATIC_PATHS = [
  "",
  "/negocios",
  "/ia",
  "/mercado",
  "/brasil",
  "/politica",
  "/tech",
  "/empreende",
  "/startups",
  "/carreira",
  "/saude",
  "/agro",
  "/mundo",
  "/revista",
  "/colunistas",
  "/escola",
  // institucionais (transparência: quem somos, política editorial, contato e legais)
  "/about",
  "/editorial-policy",
  "/contact",
  "/anuncios",
  "/privacy",
  "/cookies",
  "/termos",
  "/disclaimer",
  "/acessibilidade",
];

const INSTITUTIONAL = new Set(["/about", "/editorial-policy", "/contact", "/anuncios", "/privacy", "/cookies", "/termos", "/disclaimer", "/acessibilidade"]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const staticUrls: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "hourly" : INSTITUTIONAL.has(path) ? "monthly" : "daily",
    priority: path === "" ? 1 : INSTITUTIONAL.has(path) ? 0.4 : 0.7,
  }));

  // páginas de autor (equipe confirmada + Redação Monatiza)
  staticUrls.push(
    ...ALL_AUTHOR_SLUGS.map((slug) => ({
      url: `${SITE_URL}/autor/${slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    }))
  );

  if (!supabaseUrl || !supabaseKey) return staticUrls;

  // cursos à venda na Escola de Negócios
  const { publicCourses } = await import("@/lib/schoolServer");
  const courses = await publicCourses().catch(() => []);
  staticUrls.push(
    ...courses.map((c) => ({
      url: `${SITE_URL}/escola/${c.slug}`,
      lastModified: new Date(c.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }))
  );

  const supabase = createClient(supabaseUrl, supabaseKey);
  // tenta com data de atualização (coluna nova); sem ela, só a de publicação
  type Row = { slug: string | null; created_at: string; image_url?: string | null; updated_at?: string | null };
  let articles: Row[] | null = null;
  {
    const r = await supabase
      .from("articles")
      .select("slug, created_at, image_url, updated_at")
      .eq("status", "publicado")
      .order("created_at", { ascending: false })
      .limit(5000);
    articles = (r.data as Row[] | null) ?? null;
    if (r.error) {
      const r2 = await supabase
        .from("articles")
        .select("slug, created_at, image_url")
        .eq("status", "publicado")
        .order("created_at", { ascending: false })
        .limit(5000);
      articles = (r2.data as Row[] | null) ?? null;
    }
  }

  const articleUrls: MetadataRoute.Sitemap = (articles || [])
    .filter((a) => a.slug)
    .map((article) => {
      const img = absoluteUrl(article.image_url);
      const mod = article.updated_at && toISO(article.updated_at) > toISO(article.created_at) ? article.updated_at : article.created_at;
      return {
        url: `${SITE_URL}/noticia/${article.slug}`,
        lastModified: new Date(toISO(mod)),
        changeFrequency: "weekly" as const,
        priority: 0.8,
        ...(img ? { images: [img] } : {}),
      };
    });

  return [...staticUrls, ...articleUrls];
}
