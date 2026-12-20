"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { Clock3, ChevronRight, Share2, Crown, Link2, Check } from "lucide-react";
import { HomeAdBox } from "@/components/home/HomeAdBand";
import SocialFollow from "@/components/home/SocialFollow";
import { BRAND_ICONS } from "@/components/icons/brandIcons";
import { freshTime } from "@/lib/timeAgo";
import { extractMeta, youtubeEmbedUrl } from "@/lib/youtube";
import { toISO } from "@/lib/seo";
import Paywall from "@/components/premium/Paywall";
import SubscribeCTA from "@/components/premium/SubscribeCTA";
import ContinueReading from "@/components/premium/ContinueReading";
import { supabase } from "@/lib/supabase/client";
import { useSubscriber } from "@/components/premium/SubscriberProvider";

/**
 * Divide o HTML da matéria em blocos, cortando depois de cada </p> de nível
 * superior (fora de listas, citações, figuras…). Serve para encaixar anúncios
 * entre parágrafos sem quebrar a marcação.
 */
function splitTopLevelParagraphs(html: string): string[] {
  const CONTAINERS = new Set(["blockquote", "ul", "ol", "div", "figure", "table", "section", "aside", "pre"]);
  const parts: string[] = [];
  const re = /<(\/?)([a-z0-9]+)[^>]*>/gi;
  let depth = 0;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    if (CONTAINERS.has(tag)) depth = Math.max(0, depth + (closing ? -1 : 1));
    else if (closing && tag === "p" && depth === 0) {
      parts.push(html.slice(last, re.lastIndex));
      last = re.lastIndex;
    }
  }
  const rest = html.slice(last);
  if (rest.trim()) parts.push(rest);
  return parts;
}

/** Depois de quais parágrafos entra anúncio (índice começa em 0). */
function adPositions(total: number): Set<number> {
  const pos = new Set<number>();
  if (total >= 5) pos.add(2); // depois do 3º parágrafo
  if (total >= 10) pos.add(7); // depois do 8º
  if (total >= 16) pos.add(13); // depois do 14º
  return pos;
}

/** Data e hora reais da publicação, no horário de Brasília: "20/12/2026 às 14h30". */
function publishedAt(dateStr?: string | null) {
  if (!dateStr) return "";
  const d = new Date(toISO(dateStr));
  if (Number.isNaN(d.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  );
  return `${parts.day}/${parts.month}/${parts.year} às ${parts.hour}h${parts.minute}`;
}

const X_ICON = {
  viewBox: "0 0 24 24",
  path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.742l7.746-8.855L1.5 2.25h6.817l4.265 5.638zm-1.161 17.52h1.833L7.084 4.126H5.117z",
};

type ShareLink = { label: string; bg: string; icon: { viewBox: string; path: string }; href: string };

function ShareRow({
  links,
  copied,
  onCopy,
  size = 36,
}: {
  links: ShareLink[];
  copied: boolean;
  onCopy: () => void;
  size?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Compartilhar no ${l.label}`}
          title={l.label}
          className="flex items-center justify-center rounded-full text-white transition hover:scale-105 hover:opacity-90"
          style={{ background: l.bg, width: size, height: size }}
        >
          <svg viewBox={l.icon.viewBox} width={size * 0.46} height={size * 0.46} fill="currentColor" aria-hidden="true">
            <path d={l.icon.path} />
          </svg>
        </a>
      ))}
      <button
        type="button"
        onClick={onCopy}
        aria-label="Copiar link"
        title="Copiar link"
        className="flex items-center justify-center rounded-full border border-zinc-200 text-zinc-600 transition hover:border-zinc-900 hover:text-zinc-900"
        style={{ width: size, height: size }}
      >
        {copied ? <Check size={size * 0.42} /> : <Link2 size={size * 0.42} />}
      </button>
    </div>
  );
}

type Article = Record<string, any>;

export default function ArticleClient({
  article,
  related,
  moreToRead = [],
  body: initialBody = null,
  locked: initialLocked = false,
  preview = null,
}: {
  article: Article;
  related: Article[];
  moreToRead?: Article[];
  body?: string | null;
  locked?: boolean;
  preview?: string | null;
}) {
  const { isSubscriber } = useSubscriber();
  const [body, setBody] = useState<string | null>(initialBody);
  const [locked, setLocked] = useState<boolean>(initialLocked);

  // Matéria premium veio travada do servidor (SSR anônimo). No cliente,
  // se houver sessão de assinante ativo / staff, busca o corpo via RPC e destrava.
  useEffect(() => {
    if (!initialLocked) return;
    let active = true;
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return; // visitante: segue travado, mostrando o paywall
      const { data } = await supabase.rpc("get_article_body", { p_slug: article.slug });
      if (active && data) {
        setBody(data as string);
        setLocked(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialLocked, article.slug]);


  // vídeo do YouTube e crédito da foto guardados no início do conteúdo (ver lib/youtube.ts)
  const { videoId, videoPos, credit, html: bodyContent } = extractMeta(body || "");
  const isHtml = /<[a-z][\s\S]*>/i.test(bodyContent);
  const blocks = isHtml
    ? splitTopLevelParagraphs(bodyContent)
    : bodyContent.split(/\n\n+/).map((t: string) => t.trim()).filter(Boolean);
  const adsAfter = adPositions(blocks.length);
  // vídeo incorporado: no meio do texto ou depois do último parágrafo
  const videoAfter = videoId
    ? videoPos === "final"
      ? blocks.length - 1
      : Math.max(0, Math.ceil(blocks.length / 2) - 1)
    : -1;
  const published = publishedAt(article.created_at);
  const [copied, setCopied] = useState(false);
  const teaserParas = (preview || "")
    .split(/\n\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // assinatura: prefere o nome de jornalismo; ignora e-mails (matérias antigas)
  const rawAuthor = article.journalist_name || article.author || "";
  const authorName =
    rawAuthor && !String(rawAuthor).includes("@") ? rawAuthor : "Redação Monatiza";

  const shareUrl = `https://www.monatiza.com/noticia/${article.slug}`;

  const shareLinks = [
    { label: "WhatsApp", bg: "#25D366", icon: BRAND_ICONS.whatsapp, href: `https://wa.me/?text=${encodeURIComponent(article.title + " " + shareUrl)}` },
    { label: "Facebook", bg: "#0866FF", icon: BRAND_ICONS.facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
    { label: "X", bg: "#000000", icon: X_ICON, href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}` },
    { label: "LinkedIn", bg: "#0A66C2", icon: BRAND_ICONS.linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}` },
  ];

  const copyLink = () => {
    if (typeof navigator === "undefined") return;
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };


  return (
    <div className="bg-white text-black min-h-screen">

      {/* ── BREADCRUMB ── */}
      <nav aria-label="Você está em" className="border-b border-zinc-100">
        <div className="mx-auto flex max-w-[1280px] items-center gap-1.5 px-4 py-3 text-[12px]">
          <Link href="/" className="font-medium text-zinc-400 transition-colors hover:text-zinc-900">
            Início
          </Link>
          {article.category && (
            <>
              <ChevronRight size={12} className="text-zinc-300" />
              <span className="font-semibold text-[#dc2626]">{article.category}</span>
            </>
          )}
        </div>
      </nav>

      {/* ── LAYOUT: [anúncio esquerdo] [matéria] [lateral] ── */}
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-10 px-4 py-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[160px_minmax(0,1fr)_300px] xl:gap-8">

        {/* ── COLUNA ESQUERDA: anúncio vertical (telas largas) ── */}
        <div className="sticky top-[148px] hidden xl:block">
          <HomeAdBox placement="articleSidebar2" tall minWidth={1280} />
        </div>

        {/* ── COLUNA ARTIGO ── */}
        <article className="mx-auto w-full min-w-0 max-w-[720px]">

          {/* Categoria + selo Premium */}
          <div className="mb-3 flex items-center gap-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#dc2626]">
              {article.category}
            </span>
            {article.is_premium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1b1b1b] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
                <Crown size={11} className="text-[#E0263B]" /> Premium
              </span>
            )}
          </div>

          {/* Título */}
          <h1 className="mb-4 font-serif text-[30px] font-black leading-[1.1] tracking-tight text-zinc-950 sm:text-[38px] md:text-[42px]">
            {article.title}
          </h1>

          {/* Linha fina */}
          {article.excerpt && (
            <p className="mb-6 text-[17px] leading-[1.6] text-zinc-600 md:text-[19px]">
              {article.excerpt}
            </p>
          )}

          {/* Autor + hora + compartilhar */}
          <div className="mb-6 flex flex-col gap-4 border-y border-zinc-100 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {article.author_avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={article.author_avatar} alt={authorName} className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1b1b1b] text-[14px] font-bold text-white">
                  {authorName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-[14px] font-semibold leading-tight text-zinc-900">Por {authorName}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[12px] text-zinc-500">
                  {published && (
                    <time dateTime={toISO(article.created_at)} className="flex items-center gap-1">
                      <Clock3 size={11} /> {published}
                    </time>
                  )}
                </p>
              </div>
            </div>
            <ShareRow links={shareLinks} copied={copied} onCopy={copyLink} />
          </div>

          {/* Imagem principal + crédito */}
          {article.image_url && (
            <figure className="mb-8">
              <div className="w-full overflow-hidden rounded-xl bg-zinc-100" style={{ aspectRatio: "16/9" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={article.image_url} alt={credit || article.title} className="h-full w-full object-cover" />
              </div>
              {(credit || article.image_caption) && (
                <figcaption className="mt-2 text-[12.5px] leading-snug text-zinc-500">{credit || article.image_caption}</figcaption>
              )}
            </figure>
          )}

          {/* ── Siga-nos no Google ── */}
          <div className="mb-8 flex w-full flex-col items-start gap-2.5 rounded-xl bg-[#f6f6f7] px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
            <span className="font-serif text-[16px] font-semibold text-zinc-800">Siga-nos no</span>
            <a
              href="https://profile.google.com/@monatizabrazil?source=srp&token=bWlkOiAvZy8xMXAyYms4eHY0&pane_nb_mode=2&hl=pt-BR"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Seguir a Monatiza no Google"
              className="flex max-w-full items-center transition hover:opacity-80"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/google-search-profile-badge.svg"
                alt="Perfil da Monatiza na Pesquisa Google"
                width="180"
                height="46"
                loading="eager"
                decoding="async"
                className="block h-auto max-h-[40px] w-auto max-w-full"
              />
            </a>
          </div>

          {locked ? (
            /* Prévia (teaser) + paywall elegante para o visitante */
            <>
              {teaserParas.length > 0 && (
                <div className="article-body">
                  {teaserParas.map((p, i) => (
                    <p key={i}>
                      {p}
                      {i === teaserParas.length - 1 ? "…" : ""}
                    </p>
                  ))}
                </div>
              )}
              <Paywall />
            </>
          ) : (
            <>
              {/* Corpo do artigo, com anúncios entre os parágrafos */}
              <div className="article-body">
                {blocks.map((block: string, i: number) => (
                  <Fragment key={i}>
                    {isHtml ? <div dangerouslySetInnerHTML={{ __html: block }} /> : <p>{block}</p>}
                    {i === videoAfter && videoId && (
                      <figure className="my-8 font-sans">
                        <div className="relative w-full overflow-hidden rounded-xl bg-black" style={{ aspectRatio: "16/9" }}>
                          <iframe
                            src={youtubeEmbedUrl(videoId)}
                            title={`Vídeo: ${article.title}`}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                          />
                        </div>
                        <figcaption className="mt-2 text-[12.5px] text-zinc-500">Vídeo incorporado · YouTube</figcaption>
                      </figure>
                    )}
                    {adsAfter.has(i) && (
                      <div className="my-9 font-sans">
                        <HomeAdBox placement="articleInline" plain label="Continua após a publicidade" />
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>

              {/* ── CTA Google Reader Revenue Manager ── */}
              <div rrm-inline-cta="0942f4c4-86d9-468a-ab2f-d255a1b4cd69" className="my-8" />

              {/* ── ANÚNCIO: fim da matéria ── */}
              <div className="mt-10 font-sans">
                <HomeAdBox placement="articleBottom" plain />
              </div>

              {/* Tags */}
              {article.tags && article.tags.length > 0 && (
                <div className="mt-10 flex flex-wrap gap-2 border-t border-zinc-100 pt-6">
                  {(Array.isArray(article.tags) ? article.tags : article.tags.split(",")).map((tag: string) => (
                    <span
                      key={tag}
                      className="rounded-full bg-zinc-100 px-3 py-1 text-[12px] font-medium text-zinc-600"
                    >
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}

              {/* Card de assinatura no fim da matéria (visitante) */}
              <SubscribeCTA />
            </>
          )}

          {/* Compartilhar rodapé */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 px-5 py-4">
            <span className="flex items-center gap-2 text-[14px] font-semibold text-zinc-800">
              <Share2 size={16} /> Gostou? Compartilhe esta matéria
            </span>
            <ShareRow links={shareLinks} copied={copied} onCopy={copyLink} size={40} />
          </div>
        </article>

        {/* ── LATERAL DIREITA ── */}
        <aside className="w-full space-y-6 lg:self-stretch" aria-label="Leia também e publicidade">
          {/* no celular o anúncio do fim da matéria já vem logo antes */}
          <HomeAdBox placement="articleSidebar" minWidth={1024} />

          <section className="rounded-2xl border border-zinc-200 bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 text-[16px] font-bold tracking-tight text-zinc-950">
              <span className="h-4 w-1 rounded-full bg-[#dc2626]" aria-hidden="true" />
              Leia também
            </h2>
            {related.length > 0 ? (
              <div className="divide-y divide-zinc-100">
                {related.map((item) => (
                  <Link
                    href={`/noticia/${item.slug}`}
                    key={item.id}
                    className="group grid grid-cols-[84px_minmax(0,1fr)] gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="aspect-square overflow-hidden rounded-lg bg-zinc-100">
                      {item.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#dc2626]">
                        {item.category}
                        {item.is_premium && <Crown size={10} className="text-[#1b1b1b]" />}
                      </span>
                      <h3 className="mt-0.5 line-clamp-3 text-[14px] font-semibold leading-snug text-zinc-900 transition-colors group-hover:text-[#dc2626]">
                        {item.title}
                      </h3>
                      {freshTime(item.created_at) && (
                        <span className="mt-1 flex items-center gap-1 text-[11px] text-zinc-400">
                          <Clock3 size={10} /> {freshTime(item.created_at)}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-zinc-400">Nenhum artigo relacionado.</p>
            )}
          </section>

          <HomeAdBox placement="articleSidebar2" />

          <SocialFollow />

          {/* Anúncio que acompanha a rolagem */}
          <div className="sticky top-[148px]">
            <HomeAdBox placement="articleSidebar" tall minWidth={1024} />
          </div>
        </aside>
      </div>

      {/* ── CONTINUE LENDO: recomendações full-width ── */}
      <ContinueReading items={moreToRead as any} />

      {/* ── ESTILOS DO CORPO DO ARTIGO ── */}
      <style>{`
        .article-body {
          font-family: Georgia, 'Times New Roman', serif;
          font-size: 18px;
          line-height: 1.85;
          color: #1a1a1a;
        }
        .article-body p { margin-bottom: 1.5em; }
        .article-body h2 {
          font-size: 26px; font-weight: 800; line-height: 1.2;
          color: #0a0a0a; margin: 2em 0 0.75em; font-family: Georgia, serif;
        }
        .article-body h3 {
          font-size: 20px; font-weight: 700; line-height: 1.3;
          color: #111; margin: 1.75em 0 0.6em; font-family: Georgia, serif;
        }
        .article-body blockquote {
          border-left: 3px solid #dc2626; padding-left: 1.25rem; margin: 2em 0;
          color: #444; font-style: italic; font-size: 19px;
        }
        .article-body a {
          color: #dc2626; text-decoration: underline; text-underline-offset: 3px;
        }
        .article-body strong { font-weight: 700; color: #0a0a0a; }
        .article-body ul, .article-body ol { padding-left: 1.5rem; margin-bottom: 1.5em; }
        .article-body ul { list-style: disc; }
        .article-body ol { list-style: decimal; }
        .article-body li { margin-bottom: 0.5em; }
        .article-body img { width: 100%; height: auto; margin: 2em 0; }
        .article-body figure { margin: 2em 0; }
        .article-body figcaption {
          font-size: 12.5px; color: #71717a; text-align: left;
          margin-top: 0.5em; font-family: system-ui, sans-serif;
        }
        .article-body hr { border: none; border-top: 1px solid #e5e7eb; margin: 2.5em 0; }
      `}</style>
    </div>
  );
}
