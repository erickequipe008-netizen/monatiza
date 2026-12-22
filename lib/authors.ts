/**
 * Autores com página pública (/autor/[slug]).
 * Confirmados pela Redação: equipe da Monatiza + Luciana Paula.
 * Colunistas assinantes NÃO ganham página (a assinatura aparece sem link).
 * Para incluir alguém, acrescente o nome exatamente como assina as matérias.
 */
export const TEAM_AUTHORS = [
  "Rafael Andrade",
  "Camila Rocha",
  "Beatriz Nogueira",
  "Erick Boniz",
  "Lucas Mendes",
  "Erick Sousa",
  "Luciana Paula",
];

/**
 * Bio da página de autor definida pela Redação (tem prioridade sobre o painel).
 * Quem não está nesta lista usa a bio do painel (tabela journalists):
 * Erick Boniz edita a própria em Admin → Perfil (Currículo / biografia).
 */
export const AUTHOR_BIOS: Record<string, string> = {
  "Rafael Andrade": "Jornalista e escritor independente, com formação pela Fundação Getulio Vargas (FGV).",
  "Camila Rocha": "Jornalista formada em Jornalismo e Marketing Digital pela Uniasselvi.",
  "Beatriz Nogueira": "Formada em Jornalismo e Gestão Comercial pela PUC. Autora de dois livros.",
  "Lucas Mendes": "Formado em Jornalismo e Publicidade pela FMU.",
  "Luciana Paula":
    "Luciana Paula Simões Evangelista é comunicadora, apresentadora, escritora e empreendedora em Piracicaba (SP) e região, com 32 anos de carreira. Apresenta o programa Acontece, na Rádio Educadora FM 88,1. Bacharel em Comunicação Social, com habilitação em Jornalismo e registro DRT, e formada em Tecnologia em Teologia, começou no rádio aos 17 anos e recebeu homenagens nacionais pela trajetória.",
};

/** Redes oficiais informadas pela Redação (completam o perfil do painel). */
export const AUTHOR_LINKS: Record<string, { instagram?: string; linkedin?: string; website?: string }> = {
  "Luciana Paula": {
    instagram: "https://www.instagram.com/lucianapaulaapresentadora/",
    linkedin: "https://br.linkedin.com/in/luciana-paula-sim%C3%B5es-evangelista-350883101",
  },
};

export const NEWSROOM = "Redação Monatiza";
export const NEWSROOM_SLUG = "redacao-monatiza";

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Assinaturas que são a própria redação: "Redação", e-mails, vazio. */
export const isNewsroomByline = (raw?: string | null) => {
  const s = (raw || "").trim();
  return !s || s.includes("@") || /^reda[cç][aã]o\b/i.test(s);
};

/** Nome exibido na matéria (e-mails e variações de "Redação" viram "Redação Monatiza"). */
export function bylineName(journalistName?: string | null, author?: string | null): string {
  const raw = (journalistName || "").trim() || (author || "").trim();
  if (isNewsroomByline(raw)) return NEWSROOM;
  return raw;
}

const TEAM_BY_SLUG = new Map(TEAM_AUTHORS.map((n) => [slugify(n), n]));

/** Link da página do autor (ou null para quem não tem página). */
export function authorHref(name: string): string | null {
  if (name === NEWSROOM) return `/autor/${NEWSROOM_SLUG}`;
  const slug = slugify(name);
  return TEAM_BY_SLUG.has(slug) ? `/autor/${slug}` : null;
}

/** Nome do autor a partir do slug da página (null = sem página). */
export function authorFromSlug(slug: string): string | null {
  if (slug === NEWSROOM_SLUG) return NEWSROOM;
  return TEAM_BY_SLUG.get(slug) ?? null;
}

export const ALL_AUTHOR_SLUGS = [NEWSROOM_SLUG, ...TEAM_AUTHORS.map(slugify)];
