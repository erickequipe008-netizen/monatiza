"use client";

import Link from "next/link";
import { ArrowRight, Clock3, PenLine } from "lucide-react";

import type { CommercialAdData } from "@/components/home/CommercialAd";
import { HomeAdBox } from "@/components/home/HomeAdBand";
import { BRAND_ICONS } from "@/components/icons/brandIcons";
import { SOCIAL_LINKS, type SocialKey } from "@/lib/social";
import { timeAgo } from "@/lib/timeAgo";
import type { MagazinePublic } from "@/types/magazine";

type SidebarArticle = {
  id: string | number;
  slug: string;
  title: string;
  category?: string | null;
  image_url?: string | null;
  image?: string | null;
  created_at?: string;
};

type HomeSidebarProps = {
  commercialAd1?: CommercialAdData | null;
  commercialAd2?: CommercialAdData | null;
  /** Lista "Mais recentes" (numerada). */
  latest?: SidebarArticle[];
  /** Lista "Leia também" (com miniatura). */
  more?: SidebarArticle[];
  /** Edição mais recente da revista. */
  magazine?: MagazinePublic | null;
};

/* Cores oficiais das marcas */
const SOCIAL_STYLE: Record<SocialKey, React.CSSProperties> = {
  instagram: { background: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)" },
  linkedin: { background: "#0A66C2" },
  youtube: { background: "#FF0000" },
  facebook: { background: "#0866FF" },
  whatsapp: { background: "#25D366" },
};

function SideTitle({ children, href }: { children: React.ReactNode; href?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-[16px] font-bold tracking-tight text-zinc-950">
        <span className="h-4 w-1 rounded-full bg-[#dc2626]" aria-hidden="true" />
        {children}
      </h3>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1 text-[12px] font-semibold text-zinc-500 transition hover:text-zinc-950">
          Ver mais <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

const card = "rounded-2xl border border-zinc-200 bg-white p-5";

export default function HomeSidebar({
  commercialAd1,
  commercialAd2,
  latest = [],
  more = [],
  magazine = null,
}: HomeSidebarProps) {
  return (
    <aside className="w-full" aria-label="Destaques laterais">
      <div className="space-y-6">
        {/* PUBLICIDADE 1 */}
        <HomeAdBox placement="homeInFeed" ad={commercialAd1} />

        {/* MAIS RECENTES — lista numerada */}
        {latest.length > 0 && (
          <section className={card}>
            <SideTitle>Mais recentes</SideTitle>
            <ol className="divide-y divide-zinc-100">
              {latest.map((a, i) => (
                <li key={a.id}>
                  <Link href={`/noticia/${a.slug}`} className="group flex gap-3.5 py-3 first:pt-0">
                    <span className="w-6 shrink-0 text-[24px] font-bold leading-none text-[#dc2626]/80 tabular-nums">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      {a.category && (
                        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">{a.category}</span>
                      )}
                      <p className="mt-0.5 line-clamp-3 text-[14px] font-semibold leading-snug text-zinc-900 transition-colors group-hover:text-[#dc2626]">
                        {a.title}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* REDES SOCIAIS — ícones oficiais */}
        <section className={card}>
          <SideTitle>Siga a Monatiza</SideTitle>
          <div className="grid grid-cols-5 gap-2">
            {SOCIAL_LINKS.map((s) => {
              const icon = BRAND_ICONS[s.key];
              const inner = (
                <>
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-sm transition group-hover:scale-105"
                    style={SOCIAL_STYLE[s.key]}
                  >
                    <svg viewBox={icon.viewBox} width={20} height={20} fill="currentColor" aria-hidden="true">
                      <path d={icon.path} />
                    </svg>
                  </span>
                  <span className="text-[10.5px] text-zinc-500">{s.label}</span>
                </>
              );
              return s.url ? (
                <a
                  key={s.key}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Monatiza no ${s.label}`}
                  className="group flex flex-col items-center gap-1.5"
                >
                  {inner}
                </a>
              ) : (
                <span key={s.key} className="group flex flex-col items-center gap-1.5" title={`${s.label} em breve`}>
                  {inner}
                </span>
              );
            })}
          </div>
          <Link
            href="/comunidade"
            className="mt-4 flex items-center justify-center gap-1.5 rounded-full bg-[#f6f6f7] py-2.5 text-[13px] font-semibold text-zinc-800 transition hover:bg-[#ececee]"
          >
            Entre na Comunidade Monatiza <ArrowRight size={14} />
          </Link>
        </section>

        {/* PUBLICIDADE 2 */}
        <HomeAdBox placement="homeInFeed" />

        {/* LEIA TAMBÉM — com miniatura */}
        {more.length > 0 && (
          <section className={card}>
            <SideTitle>Leia também</SideTitle>
            <div className="divide-y divide-zinc-100">
              {more.map((a) => {
                const img = a.image_url || a.image;
                return (
                  <Link
                    key={a.id}
                    href={`/noticia/${a.slug}`}
                    className="group grid grid-cols-[76px_minmax(0,1fr)] gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="aspect-square overflow-hidden rounded-lg bg-zinc-100">
                      {img && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={a.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      )}
                    </div>
                    <div className="min-w-0">
                      {a.category && (
                        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#dc2626]">{a.category}</span>
                      )}
                      <p className="mt-0.5 line-clamp-3 text-[13.5px] font-semibold leading-snug text-zinc-900 transition-colors group-hover:text-[#dc2626]">
                        {a.title}
                      </p>
                      {a.created_at && (
                        <span className="mt-1 flex items-center gap-1 text-[11px] text-zinc-400">
                          <Clock3 size={10} /> {timeAgo(a.created_at)}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* REVISTA — edição mais recente */}
        <section className="rounded-2xl bg-[#f6f6f7] p-5">
          <span
            className="text-[12px] font-semibold"
            style={{ background: "linear-gradient(100deg,#e0263b,#ef5a3c,#f0a43c)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
          >
            Revista Monatiza
          </span>
          {magazine ? (
            <Link href={`/revista/${magazine.slug}`} className="group mt-3 grid grid-cols-[96px_minmax(0,1fr)] gap-4">
              <div className="aspect-[3/4] overflow-hidden rounded-xl bg-white shadow-sm">
                {magazine.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={magazine.cover_url} alt={`Capa da revista ${magazine.title}`} loading="lazy" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 self-center">
                {magazine.edition && <span className="text-[11px] font-medium text-zinc-500">Edição {magazine.edition}</span>}
                <p className="mt-0.5 line-clamp-3 text-[15px] font-semibold leading-snug text-zinc-950 group-hover:underline">{magazine.title}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-zinc-600">
                  Ler edição <ArrowRight size={12} />
                </span>
              </div>
            </Link>
          ) : (
            <p className="mt-2 text-[15px] font-semibold leading-snug text-zinc-950">
              Informação para quem transforma ideias em movimento.
            </p>
          )}
          <Link
            href="/revista"
            className="mt-4 flex items-center justify-center gap-1.5 rounded-full bg-[#1b1b1b] py-2.5 text-[13px] font-medium text-white transition hover:bg-black"
          >
            Todas as edições <ArrowRight size={14} />
          </Link>
        </section>

        {/* FAÇA PARTE — colunistas */}
        <section className="rounded-2xl bg-[#1b1b1b] p-6 text-white">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dc2626]">
            <PenLine size={18} />
          </span>
          <h3 className="mt-4 text-[19px] font-bold leading-tight">Sua voz também pode estar na Monatiza.</h3>
          <p className="mt-2 text-[14px] leading-6 text-zinc-300">
            Compartilhe conhecimento, experiências e ideias com nossos leitores.
          </p>
          <Link
            href="/colunistas"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-[#1b1b1b] transition hover:bg-zinc-200"
          >
            Seja colunista <ArrowRight size={14} />
          </Link>
        </section>

        {/* PUBLICIDADE 3 — vertical */}
        <HomeAdBox placement="homeInFeed" ad={commercialAd2} tall />

        {/* NEWSLETTER */}
        <section className={card}>
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#dc2626]">Newsletter gratuita</span>
          <h3 className="mt-2 text-[17px] font-bold leading-tight text-zinc-950">As principais notícias direto no seu e-mail.</h3>
          <p className="mt-2 text-[13.5px] leading-5 text-zinc-600">Os destaques da Monatiza, toda manhã.</p>
          <Link
            href="#newsletter"
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-zinc-300 px-4 py-2 text-[13px] font-semibold text-zinc-900 transition hover:border-zinc-900"
          >
            Quero receber <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </aside>
  );
}
