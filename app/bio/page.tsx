import type { Metadata } from "next";
import { Libre_Franklin, Source_Serif_4 } from "next/font/google";
import { ArrowUpRight, BookOpen, GraduationCap, MailOpen, Megaphone, Newspaper, PenLine, Users } from "lucide-react";
import CoverRail from "@/components/bio/CoverRail";
import { CopyEmail, FillSpot, Headlines } from "@/components/bio/Extras";
import Halftone from "@/components/bio/Halftone";
import { BRAND_ICONS } from "@/components/bio/brandIcons";
import { bioCovers, bioNews } from "@/lib/bio";
import { SITE_URL } from "@/lib/seo";
import { SUPPORT_WHATSAPP } from "@/lib/support";
import s from "./bio.module.css";

// revistas e manchetes novas aparecem em até 5 minutos
export const revalidate = 300;

const serif = Source_Serif_4({ subsets: ["latin"], display: "swap", variable: "--bio-serif" });
const sans = Libre_Franklin({ subsets: ["latin"], display: "swap", variable: "--bio-sans" });

const description = "Portal, cursos, revista, comunidade e redes sociais da Monatiza em um só lugar.";
export const metadata: Metadata = {
  title: { absolute: "Monatiza: links" },
  description,
  alternates: { canonical: `${SITE_URL}/bio` },
  openGraph: { title: "Monatiza", description, url: `${SITE_URL}/bio`, type: "website" },
};

const WHATSAPP = `https://wa.me/${SUPPORT_WHATSAPP}`;

const LINKS = [
  [Newspaper, "Portal de notícias", "As notícias do dia em monatiza.com", "/"],
  [GraduationCap, "Escola de Negócios", "Cursos de negócios, IA, tecnologia e saúde", "/escola"],
  [BookOpen, "Revista", "Histórias de quem empreende no Brasil", "/revista"],
  [Users, "Comunidade", "App e site gratuitos para trocar ideias e fazer contatos", "/comunidade"],
  [MailOpen, "Newsletter gratuita", "Os destaques da manhã no seu e-mail", "/#newsletter"],
  [PenLine, "Seja colunista", "Escreva para os leitores da Monatiza", "/colunistas"],
  [Megaphone, "Anuncie", "Publicidade e parcerias com a Monatiza", "/anuncios"],
] as const;

const SOCIAL = [
  ["instagram", "Instagram", "@monatizabrazil", "https://www.instagram.com/monatizabrazil/", "#c5297a"],
  ["youtube", "YouTube", "@monatizabrazil", "https://www.youtube.com/@monatizabrazil", "#d60000"],
  ["whatsapp", "WhatsApp", "Fale com a equipe", WHATSAPP, "#0c7a43"],
  ["linkedin", "LinkedIn", "Monatiza Brazil", "https://www.linkedin.com/company/monatiza-brazil/", "#0a66c2"],
  ["tiktok", "TikTok", "@monatizabrazil", "https://www.tiktok.com/@monatizabrazil", "#000"],
  ["facebook", "Facebook", "@monatizabrazil", "https://www.facebook.com/monatizabrazil", "#0b5fcc"],
] as const;

const EDITORIAS = [
  ["Negócios", "negocios"],
  ["Inteligência Artificial", "ia"],
  ["Mercado", "mercado"],
  ["Brasil", "brasil"],
  ["Política", "politica"],
  ["Tecnologia", "tech"],
  ["Startups", "startups"],
  ["Carreira", "carreira"],
  ["Saúde", "saude"],
  ["Agro", "agro"],
  ["Mundo", "mundo"],
];

const Brand = ({ name }: { name: keyof typeof BRAND_ICONS }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={BRAND_ICONS[name]} />
  </svg>
);

const color = (c: string) => ({ "--f": c }) as React.CSSProperties;

export default async function BioPage() {
  const [covers, news] = await Promise.all([bioCovers(), bioNews()]);

  return (
    <div className={`${serif.variable} ${sans.variable} ${s.page}`}>
      <FillSpot />
      <Halftone covers={covers}>
        <h1>monatiza</h1>
        <p>Negócios, inteligência artificial, economia e tecnologia.</p>
      </Halftone>

      <main>
        <nav className={s.tick} aria-label="Editorias do portal">
          <div>
            {[0, 1].map((k) =>
              EDITORIAS.map(([t, u]) => (
                <a key={k + u} href={`/${u}`} {...(k ? { tabIndex: -1, "aria-hidden": true } : {})}>
                  {t}
                </a>
              ))
            )}
          </div>
        </nav>

        <section className={s.links} aria-label="Links principais">
          <Headlines news={news} />
          {LINKS.map(([Icon, t, d, u], n) => (
            <a key={u} href={u} data-fill className={`${s.row} ${s.fill} ${n ? "" : s.first}`} style={{ "--i": n } as React.CSSProperties}>
              <i>
                <Icon size={21} aria-hidden="true" />
              </i>
              <span>
                <b>{t}</b>
                <small>{d}</small>
              </span>
              <ArrowUpRight size={22} aria-hidden="true" className={s.arrow} />
            </a>
          ))}
        </section>

        {covers.length > 1 && (
          <section className={s.mag}>
            <h2>Revista Empreende</h2>
            <p>Capas direto da loja. Toque em uma edição para abrir.</p>
            <CoverRail covers={covers} />
          </section>
        )}

        <section className={s.social}>
          <h2>Siga a Monatiza</h2>
          <div className={s.tiles}>
            {SOCIAL.map(([icon, t, d, u, c]) => (
              <a key={t} href={u} target="_blank" rel="noopener noreferrer" data-fill className={`${s.tile} ${s.fill}`} style={color(c)}>
                <Brand name={icon} />
                <b>{t}</b>
                <span>{d}</span>
              </a>
            ))}
          </div>
        </section>

        <footer className={s.footer}>
          <h2>Fale com a gente</h2>
          <p>Publicidade, parcerias, cursos e imprensa.</p>
          <div className={s.act}>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" data-fill className={`${s.fill} ${s.wa}`}>
              <Brand name="whatsapp" />
              WhatsApp
            </a>
            <CopyEmail email="contato@monatiza.com" />
          </div>
          <div className={s.fine}>
            <a href="/about">Sobre</a>
            <a href="/privacy">Privacidade</a>
            <a href="/termos">Termos de uso</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
