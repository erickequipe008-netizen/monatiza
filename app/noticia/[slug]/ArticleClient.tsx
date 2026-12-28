"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { ChevronDown, Clock3, Share2, Crown, Link2, Check } from "lucide-react";
import { HomeAdBox } from "@/components/home/HomeAdBand";
import SocialFollow from "@/components/home/SocialFollow";
import { BRAND_ICONS } from "@/components/icons/brandIcons";
import { freshTime } from "@/lib/timeAgo";
import { extractMeta, youtubeEmbedUrl } from "@/lib/youtube";
import { toISO } from "@/lib/seo";
import { authorHref, bylineName } from "@/lib/authors";
import type { ArticleExtras } from "./page";
import ArticleComments from "@/components/comments/ArticleComments";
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

/** Quantos blocos aparecem antes do "Continuar lendo". Matéria curta aparece inteira. */
const PREVIEW_CHARS = 1100;
function previewBlocks(blocks: string[]): number {
  const size = blocks.map((b) => b.replace(/<[^>]+>/g, "").trim().length);
  const total = size.reduce((a, b) => a + b, 0);
  let shown = 0;
  for (let i = 0; i < blocks.length; i++) {
    shown += size[i];
    if (shown >= PREVIEW_CHARS) return total - shown > 500 ? i + 1 : blocks.length;
  }
  return blocks.length;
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
  pills = false,
}: {
  links: ShareLink[];
  copied: boolean;
  onCopy: () => void;
  size?: number;
  /** Botões com o nome da rede (padrão do topo da matéria). */
  pills?: boolean;
}) {
  if (pills) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Compartilhar no ${l.label}`}
            className={`${
              l.label === "LinkedIn" ? "hidden sm:inline-flex" : "inline-flex"
            } h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-white transition hover:opacity-90 md:h-9 md:px-3.5 md:text-[13px]`}
            style={{ background: l.bg }}
          >
            <svg viewBox={l.icon.viewBox} width={14} height={14} fill="currentColor" aria-hidden="true">
              <path d={l.icon.path} />
            </svg>
            {l.label}
          </a>
        ))}
        <button
          type="button"
          onClick={onCopy}
          aria-label="Copiar link"
          title="Copiar link"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 transition hover:border-zinc-900 hover:text-zinc-900 md:h-9 md:w-9"
        >
          {copied ? <Check size={14} /> : <Link2 size={14} />}
        </button>
      </div>
    );
  }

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
  extras = { sources: [], photo_credit: null, updated_at: null, reviewer: null },
}: {
  article: Article;
  related: Article[];
  moreToRead?: Article[];
  body?: string | null;
  locked?: boolean;
  preview?: string | null;
  extras?: ArticleExtras;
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
  const cut = previewBlocks(blocks);
  const [opened, setOpened] = useState(false);
  const open = opened || isSubscriber || cut >= blocks.length; // assinante lê direto
  const restRef = useRef<HTMLDivElement>(null);

  // veio direto para os comentários (ex.: voltou do login): abre a matéria e desce até eles
  useEffect(() => {
    if (window.location.hash !== "#comentarios") return;
    queueMicrotask(() => setOpened(true));
    const t = setTimeout(() => document.getElementById("comentarios")?.scrollIntoView(), 150);
    return () => clearTimeout(t);
  }, []);

  function expand() {
    setOpened(true);
    requestAnimationFrame(() => restRef.current?.focus({ preventScroll: true }));
  }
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
  // assinatura: e-mails e variações de "Redação" viram "Redação Monatiza"
  const authorName = bylineName(article.journalist_name, article.author);
  const authorLink = authorHref(authorName);
  // atualização: só mostra se foi editada depois de publicada (mais de 10 min)
  const updated =
    extras.updated_at && new Date(toISO(extras.updated_at)).getTime() - new Date(toISO(article.created_at)).getTime() > 10 * 60 * 1000
      ? publishedAt(extras.updated_at)
      : "";
  const photoCredit = extras.photo_credit || credit || article.image_caption || "";

  const ad = (
    <div className="my-9 font-sans">
      <HomeAdBox placement="articleInline" plain label="Continua após a publicidade" />
    </div>
  );
  const renderBlock = (block: string, i: number) => (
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
        </figure>
      )}
      {adsAfter.has(i) && i !== cut - 1 && (open || i < cut) && ad}
    </Fragment>
  );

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


  // depois do texto: compartilhar e comentários
  const after = (
    <>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-md border border-zinc-200 px-5 py-4">
        <span className="flex items-center gap-2 text-[14px] font-semibold text-zinc-800">
          <Share2 size={16} /> Gostou? Compartilhe esta matéria
        </span>
        <ShareRow links={shareLinks} copied={copied} onCopy={copyLink} size={40} />
      </div>

      <ArticleComments key={article.id} articleId={article.id} />
    </>
  );

  return (
    <div className="bg-white text-black min-h-screen">

      {/* ── LAYOUT: [anúncio esquerdo] [matéria] [lateral] ── */}
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-10 px-4 py-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[160px_minmax(0,1fr)_300px] xl:gap-8">

        {/* ── COLUNA ESQUERDA: anúncio vertical (telas largas) ── */}
        <div className="sticky top-[148px] hidden xl:block">
          <HomeAdBox placement="articleSidebar2" tall minWidth={1280} />
        </div>

        {/* ── COLUNA ARTIGO ── */}
        <article className="mx-auto w-full min-w-0 max-w-[720px]">

          {/* Categoria + selo Premium */}
          <div className="mb-2.5 flex items-center gap-3">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#dc2626] md:text-[13px]">
              {article.category}
            </span>
            {article.is_premium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1b1b1b] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
                <Crown size={11} className="text-[#E0263B]" /> Premium
              </span>
            )}
          </div>

          {/* Título */}
          <h1 className="mb-3 font-serif text-[25px] font-black leading-[1.12] tracking-tight text-zinc-950 sm:text-[34px] md:mb-4 md:text-[40px]">
            {article.title}
          </h1>

          {/* Linha fina */}
          {article.excerpt && (
            <p className="mb-5 font-serif text-[16px] leading-[1.5] text-zinc-500 md:mb-6 md:text-[19px]">
              {article.excerpt}
            </p>
          )}

          {/* Autor + data */}
          <div className="mb-4">
            <p className="text-[14px] font-medium leading-tight text-[#dc2626] md:text-[15px]">
              {authorLink ? (
                <Link href={authorLink} className="hover:underline underline-offset-2" rel="author">
                  {authorName}
                </Link>
              ) : (
                authorName
              )}
            </p>
            <p className="mt-1 text-[12.5px] text-zinc-500 md:text-[13px]">
              {published && <time dateTime={toISO(article.created_at)}>{published}</time>}
              {updated && (
                <>
                  {" · "}atualizado em <time dateTime={toISO(extras.updated_at!)}>{updated}</time>
                </>
              )}
            </p>
            {extras.reviewer && <p className="mt-0.5 text-[12.5px] text-zinc-500">Revisão: {extras.reviewer}</p>}
          </div>

          {/* Compartilhar */}
          <div className="mb-3">
            <ShareRow links={shareLinks} copied={copied} onCopy={copyLink} pills />
          </div>

          {/* Siga a Monatiza no Google */}
          <a
            href="https://profile.google.com/@monatizabrazil?source=srp&token=bWlkOiAvZy8xMXAyYms4eHY0&pane_nb_mode=2&hl=pt-BR"
            target="_blank"
            rel="noopener noreferrer"
            className="mb-6 flex h-10 w-full items-center justify-center gap-2.5 rounded-full border border-zinc-300 px-4 text-[13px] font-medium text-zinc-800 transition hover:border-zinc-900 sm:inline-flex sm:w-auto sm:px-5 md:h-11 md:text-[14px]"
          >
            <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true">
              <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1z" />
              <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.22 6.88 8.87 4.77 12 4.77z" />
            </svg>
            Siga a Monatiza no Google
          </a>

          {/* Imagem principal + crédito */}
          {article.image_url && (
            <figure className="mb-7 md:mb-8">
              <div className="w-full overflow-hidden rounded-lg bg-zinc-100 md:rounded-xl" style={{ aspectRatio: "16/9" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={article.image_url} alt={photoCredit || article.title} className="h-full w-full object-cover" />
              </div>
              {photoCredit && (
                <figcaption className="mt-2 text-[12px] leading-snug text-zinc-500 md:text-[12.5px]">{photoCredit}</figcaption>
              )}
            </figure>
          )}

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
              {after}
            </>
          ) : (
            <>
              {/* Corpo do artigo, com anúncios entre os parágrafos */}
              <div className="article-body relative">
                {blocks.slice(0, cut).map(renderBlock)}
                {!open && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-white to-transparent" />}
              </div>

              {!open && (
                <button
                  type="button"
                  onClick={expand}
                  data-continuar
                  className="mx-auto flex h-10 items-center gap-1.5 rounded-md border border-zinc-300 bg-white pl-5 pr-4 font-sans text-[14px] font-medium text-zinc-800 transition-colors hover:border-zinc-900 hover:text-zinc-950"
                >
                  Continuar lendo <ChevronDown size={16} strokeWidth={1.75} aria-hidden />
                </button>
              )}
              {/* sem JavaScript, a matéria aparece inteira */}
              <noscript><style>{"[data-resto]{display:block!important}[data-continuar]{display:none!important}"}</style></noscript>

              {/* O resto já vem no HTML (Google lê tudo); os anúncios só carregam depois de abrir. */}
              <div ref={restRef} tabIndex={-1} data-resto className={`outline-none ${open ? "" : "hidden"}`}>
              {cut < blocks.length && (
                <div className="article-body">
                  {open && adsAfter.has(cut - 1) && ad}
                  {blocks.slice(cut).map((b: string, i: number) => renderBlock(b, i + cut))}
                </div>
              )}

              {/* ── FONTES ── */}
              {extras.sources.length > 0 && (
                <section className="mt-10 rounded-xl border border-zinc-200 px-5 py-4 font-sans" aria-labelledby="fontes">
                  <h2 id="fontes" className="text-[13px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                    Fontes
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-[14px] leading-snug">
                    {extras.sources.map((f, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-zinc-300">•</span>
                        {f.url ? (
                          <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-zinc-800 underline decoration-zinc-300 underline-offset-2 hover:decoration-zinc-800">
                            {f.name}
                          </a>
                        ) : (
                          <span className="text-zinc-800">{f.name}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* ── CTA Google Reader Revenue Manager ── */}
              <div rrm-inline-cta="0942f4c4-86d9-468a-ab2f-d255a1b4cd69" className="my-8" />

              {/* ── ANÚNCIO: fim da matéria ── */}
              {open && (
                <div className="mt-10 font-sans">
                  <HomeAdBox placement="articleBottom" plain />
                </div>
              )}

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

              {after}
              </div>

              <SubscribeCTA />
            </>
          )}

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
        @media (max-width: 640px) {
          .article-body { font-size: 17px; line-height: 1.7; }
          .article-body h2 { font-size: 22px; }
          .article-body h3 { font-size: 18px; }
        }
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
