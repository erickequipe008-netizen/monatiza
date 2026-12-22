import { NEWSROOM, NEWSROOM_SLUG, authorHref, bylineName } from "@/lib/authors";
// ─────────────────────────────────────────────────────────────
// Helpers de SEO / Google News
// ─────────────────────────────────────────────────────────────
export const SITE_URL = "https://www.monatiza.com";
export const SITE_NAME = "Monatiza";
export const SITE_LOGO = `${SITE_URL}/opengraph-image`;

/** URL absoluta (o Google não segue caminhos relativos em imagens/dados estruturados). */
export function absoluteUrl(u?: string | null): string | null {
  const s = (u || "").trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s.replace(/^http:\/\//i, "https://");
  if (s.startsWith("//")) return `https:${s}`;
  return `${SITE_URL}${s.startsWith("/") ? "" : "/"}${s}`;
}

/**
 * Normaliza datas do banco para ISO 8601 com fuso (UTC).
 * O campo `created_at` é `timestamp without time zone` e chega como
 * "2026-06-27 14:01:11.925054" (UTC). O Google News e o JSON-LD exigem
 * uma data ISO válida com fuso — por isso trocamos o espaço por "T" e
 * acrescentamos "Z".
 */
export function toISO(dateStr?: string | null): string {
  if (!dateStr) return new Date().toISOString();
  const s = String(dateStr).trim();
  // Já possui fuso (Z ou ±hh:mm)?
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(s)) {
    const d = new Date(s);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }
  const normalized = s.replace(" ", "T") + "Z";
  const d = new Date(normalized);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/** Escapa caracteres especiais para uso seguro dentro de XML. */
export function escapeXml(input?: string | null): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

type ArticleLike = {
  title?: string | null;
  slug?: string | null;
  description?: string | null;
  excerpt?: string | null;
  content?: string | null;
  image_url?: string | null;
  image?: string | null;
  category?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  journalist_name?: string | null;
  author?: string | null;
};

/** Texto-resumo seguro para descrição (sem HTML). */
export function plainText(input?: string | null, max = 200): string {
  const txt = String(input ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return txt.length > max ? txt.slice(0, max - 1).trimEnd() + "…" : txt;
}

/** Monta o JSON-LD NewsArticle (essencial para o Google News). */
export function newsArticleJsonLd(a: ArticleLike) {
  const url = `${SITE_URL}/noticia/${a.slug}`;
  const image = absoluteUrl(a.image_url) || absoluteUrl(a.image) || SITE_LOGO;
  const published = toISO(a.created_at);
  const authorName = bylineName(a.journalist_name, a.author);
  const authorPage = authorHref(authorName);
  const modified = a.updated_at && toISO(a.updated_at) > published ? toISO(a.updated_at) : published;
  const description =
    plainText(a.description) ||
    plainText(a.excerpt) ||
    plainText(a.content, 200);

  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: plainText(a.title, 110),
    description,
    image: [image],
    datePublished: published,
    dateModified: modified,
    articleSection: a.category || undefined,
    url,
    // "Redação" é a própria publicação; nomes de jornalistas são pessoas.
    author:
      authorName === NEWSROOM
        ? { "@type": "Organization", name: authorName, url: `${SITE_URL}/autor/${NEWSROOM_SLUG}` }
        : { "@type": "Person", name: authorName, ...(authorPage ? { url: `${SITE_URL}${authorPage}` } : {}) },
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: SITE_LOGO, width: 1200, height: 630 },
    },
    inLanguage: "pt-BR",
  };
}

/** Caminho da editoria a partir do nome da categoria (para o breadcrumb). */
const CATEGORY_PATHS: Record<string, string> = {
  "negócios": "/negocios",
  negocios: "/negocios",
  ia: "/ia",
  "inteligência artificial": "/ia",
  mercado: "/mercado",
  economia: "/mercado",
  brasil: "/brasil",
  "política": "/politica",
  politica: "/politica",
  tecnologia: "/tech",
  tech: "/tech",
  empreende: "/empreende",
  startups: "/startups",
  carreira: "/carreira",
  "saúde": "/saude",
  saude: "/saude",
  revista: "/revista",
};

export function categoryPath(category?: string | null): string | null {
  return CATEGORY_PATHS[String(category ?? "").trim().toLowerCase()] ?? null;
}

/** BreadcrumbList: Início › Editoria › Matéria (aparece no resultado do Google). */
export function articleBreadcrumbJsonLd(a: ArticleLike) {
  const items: { name: string; item: string }[] = [{ name: "Início", item: SITE_URL }];
  const path = categoryPath(a.category);
  if (path && a.category) items.push({ name: a.category, item: `${SITE_URL}${path}` });
  items.push({ name: plainText(a.title, 110), item: `${SITE_URL}/noticia/${a.slug}` });
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.item })),
  };
}
