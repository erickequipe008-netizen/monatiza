// app/noticia/[slug]/page.tsx
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ArticleClient from "./ArticleClient";
import { SITE_URL, absoluteUrl, newsArticleJsonLd, plainText, toISO } from "@/lib/seo";
import { authorHref, bylineName } from "@/lib/authors";
import { ARTICLE_LIST_COLUMNS } from "@/lib/articleFields";
import Breadcrumbs from "@/components/Breadcrumbs";
import { NoAds } from "@/components/ads/noAds";
import { isThin } from "@/lib/quality";
import JsonLd from "@/components/JsonLd";
import { categoryCrumb } from "@/lib/breadcrumbs";

// ISR: a página é gerada no servidor e revalidada a cada 5 min.
export const revalidate = 300;

// Cliente criado inline — roda no servidor sem depender do singleton do client.
function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Falha momentânea do banco: tenta de novo e, se continuar, lança erro. Assim o
// Next mantém a última versão boa em vez de guardar a página vazia ou "não encontrada".
async function retry<R extends { error: { code?: string; message: string } | null }>(run: () => PromiseLike<R>, okCode?: string): Promise<R> {
  for (let i = 0; ; i++) {
    const res = await run();
    if (!res.error || (okCode && res.error.code === okCode)) return res;
    if (i === 2) throw new Error(`Falha ao ler a matéria: ${res.error.message}`);
    await new Promise((ok) => setTimeout(ok, 300 * (i + 1)));
  }
}

const getArticle = cache(async (slug: string) => {
  const { data } = await retry(
    () => getSupabase().from("articles").select(ARTICLE_LIST_COLUMNS).eq("slug", slug).eq("status", "publicado").single(),
    "PGRST116" // nenhuma linha: a matéria não existe mesmo
  );
  return data;
});

// Corpo da matéria com paywall aplicado no servidor.
// Anônimo: recebe o corpo das matérias grátis; nas premium recebe null
// (→ a página mostra a prévia + paywall). Assinante/staff destravam.
export type ArticleExtras = {
  sources: { name: string; url?: string }[];
  photo_credit: string | null;
  updated_at: string | null;
  reviewer: string | null;
};

// Campos de transparência (fontes, crédito, atualização, revisor). Consulta
// separada: se as colunas ainda não existirem no banco, a matéria abre igual.
async function getExtras(slug: string): Promise<ArticleExtras> {
  const empty: ArticleExtras = { sources: [], photo_credit: null, updated_at: null, reviewer: null };
  const { data, error } = await getSupabase()
    .from("articles")
    .select("sources, photo_credit, updated_at, reviewer")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return empty;
  const src = Array.isArray(data.sources) ? data.sources : [];
  return {
    sources: src
      .filter((x: unknown): x is { name: string; url?: string } => !!x && typeof (x as { name?: unknown }).name === "string")
      .map((x: { name: string; url?: string }) => ({ name: x.name.trim(), url: (x.url || "").trim() || undefined }))
      .filter((x: { name: string }) => x.name),
    photo_credit: (data.photo_credit as string | null) || null,
    updated_at: (data.updated_at as string | null) || null,
    reviewer: (data.reviewer as string | null) || null,
  };
}

const getArticleBody = cache(async (slug: string): Promise<string | null> => {
  const { data } = await retry(() => getSupabase().rpc("get_article_body", { p_slug: slug }));
  return (data as string | null) ?? null;
});

// Texto aberto curto ou vazio: fora do Google e sem AdSense.
const isThinArticle = async (slug: string) => isThin(await getArticleBody(slug));

// Prévia (teaser) das matérias premium para o visitante: primeiros caracteres.
async function getArticlePreview(slug: string): Promise<string | null> {
  const supabase = getSupabase();
  const { data } = await supabase.rpc("get_article_preview", { p_slug: slug, p_chars: 800 });
  return (data as string | null) ?? null;
}

async function getRelated(category: string, slug: string) {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("articles")
    .select("id, title, slug, category, image_url, created_at, excerpt, is_premium")
    .eq("category", category)
    .eq("status", "publicado")
    .neq("slug", slug)
    .order("created_at", { ascending: false })
    .limit(4);
  return data || [];
}

// "Continue lendo": matérias recentes de várias editorias para o leitor
// emendar de uma na outra sem voltar. Dedup contra a atual e os relacionados.
async function getMoreToRead(slug: string, excludeSlugs: string[]) {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("articles")
    .select("id, title, slug, category, image_url, created_at, is_premium")
    .eq("status", "publicado")
    .neq("slug", slug)
    .order("created_at", { ascending: false })
    .limit(16);
  const skip = new Set(excludeSlugs);
  return (data || []).filter((a) => !skip.has(a.slug)).slice(0, 8);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return { title: "Matéria não encontrada" };
  }

  // description própria: não pode repetir o título (cai para o resumo e,
  // se precisar, para o início do texto da matéria)
  const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const differs = (t: string) => !!t && norm(t) !== norm(article.title || "");
  let desc = [plainText(article.description, 160), plainText(article.excerpt, 160)].find(differs) || "";
  if (!desc) {
    const start = plainText(await getArticlePreview(slug), 160);
    desc = differs(start) ? start : "";
  }
  // imagem própria da matéria (URL absoluta); sem ela, a arte padrão do site
  const ownImage = absoluteUrl(article.image_url) || absoluteUrl(article.image);
  const image = ownImage || `${SITE_URL}/opengraph-image`;
  const extras = await getExtras(slug);
  const author = bylineName(article.journalist_name, article.author);
  const authorPage = authorHref(author);
  const url = `${SITE_URL}/noticia/${article.slug}`;

  return {
    title: article.title,
    description: desc,
    keywords: [
      article.category,
      "Monatiza",
      "IA",
      "Tecnologia",
      "Negócios",
      article.title,
    ].filter(Boolean),
    ...((await isThinArticle(slug)) ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : {}),
    alternates: { canonical: url },
    authors: [{ name: author, ...(authorPage ? { url: `${SITE_URL}${authorPage}` } : {}) }],
    openGraph: {
      title: article.title,
      description: desc,
      url,
      siteName: "Monatiza",
      // tamanho só é declarado para a arte padrão (1200×630); a foto da matéria
      // vai sem medidas fixas para as redes não cortarem errado
      images: ownImage ? [{ url: ownImage, alt: article.title }] : [{ url: image, width: 1200, height: 630, alt: article.title }],
      locale: "pt_BR",
      type: "article",
      publishedTime: toISO(article.created_at),
      ...(extras.updated_at ? { modifiedTime: toISO(extras.updated_at) } : {}),
      authors: [authorPage ? `${SITE_URL}${authorPage}` : author],
      section: article.category || undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: desc,
      images: [image],
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) notFound();

  const [related, body, extras] = await Promise.all([
    getRelated(article.category, slug),
    getArticleBody(slug),
    getExtras(slug),
  ]);

  const moreToRead = await getMoreToRead(slug, related.map((r) => r.slug));

  // Premium + sem corpo (visitante anônimo no SSR) → mostra prévia + paywall.
  const locked = !!article.is_premium && !body;
  const preview = locked ? await getArticlePreview(slug) : null;

  const thin = await isThinArticle(slug);

  // Para o Google: matéria premium é marcada como conteúdo de assinante.
  const jsonLd = {
    ...newsArticleJsonLd({ ...article, updated_at: extras.updated_at }),
    ...(article.is_premium
      ? {
          isAccessibleForFree: false,
          hasPart: {
            "@type": "WebPageElement",
            isAccessibleForFree: false,
            cssSelector: ".article-body",
          },
        }
      : {}),
  };

  return (
    <>
      {thin && <NoAds />}
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[categoryCrumb(article.category), { name: plainText(article.title, 300), path: `/noticia/${article.slug}` }]} />
      <ArticleClient article={article} related={related} moreToRead={moreToRead} body={body} locked={locked} preview={preview} extras={extras} />
    </>
  );
}
