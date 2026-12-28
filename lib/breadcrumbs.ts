import { FEED_CATEGORIES } from "@/lib/categories";
import { SITE_URL } from "@/lib/seo";

/** Um nível da trilha: nome visível e caminho da página ("/tech"). */
export type Crumb = { name: string; path: string };

const HOME: Crumb = { name: "Início", path: "/" };

/** Editorias do portal, com o mesmo nome do título da página. */
const SECTIONS: Record<string, string> = {
  negocios: "Negócios",
  ia: "Inteligência Artificial",
  mercado: "Mercado",
  ...Object.fromEntries(FEED_CATEGORIES.map((c) => [c.slug, c.title])),
};

/** Categorias gravadas nas matérias com nome diferente do endereço da editoria. */
const ALIASES: Record<string, string> = {
  "inteligencia artificial": "ia",
  tecnologia: "tech",
  economia: "mercado",
};

export function sectionCrumb(slug: string): Crumb {
  return { name: SECTIONS[slug], path: `/${slug}` };
}

/** Editoria de uma matéria, pela categoria do banco. Sem página própria, devolve null. */
export function categoryCrumb(category?: string | null): Crumb | null {
  const key = String(category ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const slug = ALIASES[key] ?? key;
  return Object.hasOwn(SECTIONS, slug) ? sectionCrumb(slug) : null;
}

/** Trilha completa: a página inicial entra sempre; os níveis inexistentes saem. */
export function buildTrail(items: (Crumb | null)[]): Crumb[] {
  return [HOME, ...items.filter((i): i is Crumb => !!i)];
}

/** BreadcrumbList do Google: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb */
export function breadcrumbJsonLd(trail: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.path === "/" ? SITE_URL : `${SITE_URL}${c.path}`,
    })),
  };
}
