import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { Globe, Mail } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ARTICLE_LIST_COLUMNS } from "@/lib/articleFields";
import { SITE_URL, SITE_NAME, SITE_ICON, plainText } from "@/lib/seo";
import { AUTHOR_BIOS, AUTHOR_LINKS, NEWSROOM, aliasSlugTarget, authorFromSlug, authorNames, slugify } from "@/lib/authors";
import { BRAND_ICONS } from "@/components/icons/brandIcons";
import { SUPPORT_EMAIL } from "@/lib/support";
import JsonLd from "@/components/JsonLd";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 600;

type Profile = {
  photo: string | null;
  bio: string | null;
  coverage: string | null;
  instagram: string | null;
  linkedin: string | null;
  website: string | null;
};

type Card = {
  id: string | number;
  slug: string;
  title: string;
  excerpt?: string | null;
  description?: string | null;
  image_url?: string | null;
  category?: string | null;
  created_at: string;
};

/** Perfil do jornalista (só campos públicos — nunca o e-mail). */
async function getProfile(name: string): Promise<Profile | null> {
  if (name === NEWSROOM) return null;
  const fallbackBio = AUTHOR_BIOS[name] ?? null;
  const fixed = AUTHOR_LINKS[name] ?? {};
  const { data } = await supabaseAdmin.from("journalists").select("*").limit(500);
  const row = (data || []).find((j: Record<string, unknown>) =>
    [j.display_name, j.name].some((v) => typeof v === "string" && slugify(v.replace(/^\s*por\s+/i, "")) === slugify(name))
  ) as Record<string, string | null> | undefined;
  if (!row)
    return fallbackBio || fixed.instagram || fixed.linkedin
      ? { photo: null, bio: fallbackBio, coverage: null, instagram: fixed.instagram ?? null, linkedin: fixed.linkedin ?? null, website: fixed.website ?? null }
      : null;
  return {
    photo: row.avatar_url || row.avatar || null,
    // bio definida pela Redação tem prioridade; sem ela, vale a do painel (ex.: Erick Boniz)
    bio: fallbackBio || row.bio?.trim() || null,
    coverage: row.coverage || null,
    instagram: fixed.instagram || row.instagram || null,
    linkedin: fixed.linkedin || row.linkedin || null,
    website: fixed.website || row.website || null,
  };
}

async function getArticles(name: string): Promise<Card[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  let q = createClient(url, key).from("articles").select(ARTICLE_LIST_COLUMNS).eq("status", "publicado");
  q =
    name === NEWSROOM
      ? q.or("journalist_name.is.null,journalist_name.eq.,journalist_name.ilike.reda*,journalist_name.ilike.*@*")
      : q.or(authorNames(name).map((n) => `journalist_name.ilike."${n.replace(/"/g, "")}"`).join(","));
  const { data } = await q.order("created_at", { ascending: false }).limit(60);
  return (data as unknown as Card[]) || [];
}

const linkOf = (v: string | null, base: string) => (!v ? null : /^https?:\/\//i.test(v) ? v : `${base}${v.replace(/^@/, "")}`);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = authorFromSlug(slug);
  if (!name) return { title: "Autor não encontrado" };
  const profile = await getProfile(name);
  const description =
    plainText(profile?.bio, 160) ||
    (name === NEWSROOM ? `Matérias assinadas pela ${NEWSROOM}.` : `Matérias de ${name} na ${SITE_NAME}.`);
  return {
    title: name === NEWSROOM ? NEWSROOM : `${name} — autor`,
    description,
    alternates: { canonical: `${SITE_URL}/autor/${slug}` },
    openGraph: { title: name, description, url: `${SITE_URL}/autor/${slug}`, type: "profile" },
  };
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const alias = aliasSlugTarget(slug);
  if (alias) permanentRedirect(`/autor/${alias}`); // ex.: /autor/erick-sousa → /autor/erick-boniz
  const name = authorFromSlug(slug);
  if (!name) notFound();

  const [profile, articles] = await Promise.all([getProfile(name), getArticles(name)]);
  const newsroom = name === NEWSROOM;
  const links = [
    { href: linkOf(profile?.instagram ?? null, "https://www.instagram.com/"), label: "Instagram", icon: BRAND_ICONS.instagram },
    { href: linkOf(profile?.linkedin ?? null, "https://www.linkedin.com/in/"), label: "LinkedIn", icon: BRAND_ICONS.linkedin },
  ].filter((l) => l.href);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE_URL}/autor/${slug}`,
    mainEntity: newsroom
      ? { "@type": "NewsMediaOrganization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL, logo: SITE_ICON }
      : {
          "@type": "Person",
          name,
          url: `${SITE_URL}/autor/${slug}`,
          ...(profile?.bio ? { description: plainText(profile.bio, 300) } : {}),
          ...(profile?.photo ? { image: profile.photo } : {}),
          worksFor: { "@id": `${SITE_URL}/#organization` },
          sameAs: [...links.map((l) => l.href), profile?.website].filter(Boolean),
        },
  };

  return (
    <main className="bg-white">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name, path: `/autor/${slug}` }]} />

      <section className="border-b border-zinc-100">
        <div className="mx-auto flex max-w-[1000px] flex-col items-start gap-6 px-4 py-10 sm:flex-row sm:items-center md:py-14">
          {newsroom ? (
            <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[#1b1b1b] font-serif text-[28px] font-black text-white">
              m
            </span>
          ) : profile?.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.photo} alt={name} className="h-24 w-24 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[32px] font-semibold text-zinc-500">
              {name.charAt(0)}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#dc2626]">{newsroom ? "Equipe" : "Perfil"}</p>
            <h1 className="mt-1 font-serif text-[30px] font-black leading-tight tracking-tight text-zinc-950 md:text-[38px]">{name}</h1>
            {profile?.coverage && <p className="mt-1 text-[14px] text-zinc-500">Cobre: {profile.coverage}</p>}
            {newsroom ? (
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-zinc-600">
                Matérias assinadas pela equipe da {SITE_NAME}. Saiba como trabalhamos na nossa{" "}
                <Link href="/editorial-policy" className="text-[#dc2626] underline underline-offset-2">
                  política editorial
                </Link>
                .
              </p>
            ) : (
              profile?.bio && <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-zinc-600">{profile.bio}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-zinc-200 px-3.5 text-[13px] font-medium text-zinc-700 hover:border-zinc-900"
                >
                  <svg viewBox={l.icon.viewBox} width={14} height={14} fill="currentColor" aria-hidden="true">
                    <path d={l.icon.path} />
                  </svg>
                  {l.label}
                </a>
              ))}
              {profile?.website && (
                <a
                  href={linkOf(profile.website, "https://")!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-zinc-200 px-3.5 text-[13px] font-medium text-zinc-700 hover:border-zinc-900"
                >
                  <Globe size={14} /> Site
                </a>
              )}
              {newsroom && (
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-zinc-200 px-3.5 text-[13px] font-medium text-zinc-700 hover:border-zinc-900"
                >
                  <Mail size={14} /> {SUPPORT_EMAIL}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-4 py-10">
        <h2 className="mb-6 flex items-center gap-2.5 text-[20px] font-black tracking-tight text-zinc-950">
          <span className="h-[18px] w-1 rounded-full bg-[#dc2626]" />
          Matérias {newsroom ? "da Redação" : `de ${name.split(" ")[0]}`}
          <span className="text-[14px] font-medium text-zinc-400">({articles.length}{articles.length === 60 ? "+" : ""})</span>
        </h2>
        {articles.length === 0 ? (
          <p className="text-[15px] text-zinc-500">Nenhuma matéria publicada ainda.</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <Link key={a.id} href={`/noticia/${a.slug}`} className="group block">
                {a.image_url && (
                  <div className="mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-zinc-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.image_url} alt={a.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                )}
                {a.category && <span className="text-[11px] font-black uppercase tracking-widest text-[#dc2626]">{a.category}</span>}
                <h3 className="mt-1 line-clamp-3 text-[16px] font-bold leading-snug text-zinc-950 group-hover:text-[#dc2626]">{a.title}</h3>
                <p className="mt-1 text-[12px] text-zinc-400">{new Date(a.created_at).toLocaleDateString("pt-BR")}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export function generateStaticParams() {
  return [];
}

export const dynamicParams = true;
