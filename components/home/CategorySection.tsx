import Link from "next/link";
import { SectionTitle } from "@/components/home/SectionTitle";

type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  description?: string | null;
  image_url?: string | null;
  image?: string | null;
  category?: string | null;
};

type Props = {
  title: string;
  href: string;
  articles: Article[];
  dark?: boolean;
  /** Versão estreita (duas editorias lado a lado): tudo em uma coluna. */
  compact?: boolean;
};

/**
 * Bloco de editoria da capa.
 * Desktop: destaque grande à esquerda + 3 matérias com miniatura à direita,
 * e uma linha de 3 chamadas curtas embaixo. Celular: tudo empilhado.
 */
export function CategorySection({ title, href, articles, compact = false }: Props) {
  if (!articles || articles.length === 0) return null;

  const featured = articles[0];
  const secondary = articles.slice(1, 4);
  const list = articles.slice(4, 7);
  const featuredImage = featured.image_url || featured.image;

  return (
    <section className="mt-12 md:mt-14">
      <SectionTitle title={title} href={href} />

      <div className={`grid grid-cols-1 gap-6 ${compact ? "" : "md:grid-cols-[1.3fr_1fr] md:gap-8"}`}>
        {/* DESTAQUE */}
        <article>
          <Link href={`/noticia/${featured.slug}`} className="group block">
            {featuredImage && (
              <div className="aspect-[16/9] overflow-hidden rounded-xl bg-zinc-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featuredImage}
                  alt={featured.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </div>
            )}
            <h3 className="mt-4 text-[20px] font-black leading-[1.15] tracking-tight text-zinc-950 transition-colors group-hover:text-[#dc2626] md:text-[23px]">
              {featured.title}
            </h3>
            {(featured.excerpt || featured.description) && (
              <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-zinc-600">
                {featured.excerpt || featured.description}
              </p>
            )}
          </Link>
        </article>

        {/* 3 MATÉRIAS COM MINIATURA */}
        <div className={`divide-y divide-zinc-200 border-t border-zinc-200 ${compact ? "" : "md:border-t-0"}`}>
          {secondary.map((article) => {
            const image = article.image_url || article.image;
            return (
              <article key={article.id} className={`py-4 ${compact ? "" : "md:first:pt-0"}`}>
                <Link
                  href={`/noticia/${article.slug}`}
                  className="group grid grid-cols-[minmax(0,1fr)_96px] items-start gap-4 sm:grid-cols-[minmax(0,1fr)_120px]"
                >
                  <div className="min-w-0">
                    <h3 className="line-clamp-3 text-[15px] font-bold leading-snug text-zinc-900 transition-colors group-hover:text-[#dc2626] md:text-[16px]">
                      {article.title}
                    </h3>
                    {(article.excerpt || article.description) && (
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-zinc-500">
                        {article.excerpt || article.description}
                      </p>
                    )}
                  </div>
                  {image && (
                    <div className="aspect-[4/3] overflow-hidden rounded-lg bg-zinc-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image}
                        alt={article.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                </Link>
              </article>
            );
          })}
        </div>
      </div>

      {/* CHAMADAS CURTAS */}
      {list.length > 0 && (
        <div className={`grid grid-cols-1 divide-y divide-zinc-200 border-t border-zinc-200 ${compact ? "" : "mt-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0"}`}>
          {list.map((article) => (
            <Link
              key={article.id}
              href={`/noticia/${article.slug}`}
              className={`group block py-4 ${compact ? "" : "sm:px-5 sm:first:pl-0 sm:last:pr-0"}`}
            >
              <span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.15em] text-[#dc2626]">
                {title}
              </span>
              <h3 className="line-clamp-3 text-[14px] font-bold leading-snug text-zinc-900 transition-colors group-hover:text-[#dc2626]">
                {article.title}
              </h3>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
