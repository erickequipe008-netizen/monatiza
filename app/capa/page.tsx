import type { Metadata } from "next";
import Image from "next/image";
import Coverflow, { type Cover } from "@/components/capa/Coverflow";
import CoverMaker from "@/components/capa/CoverMaker";
import Motion from "@/components/capa/Motion";
import PayButton from "@/components/capa/PayButton";
import { CAPA_PRICE_LABEL, whatsapp } from "@/lib/capa";
import { paymentMethodsText } from "@/lib/capaServer";
import s from "./capa.module.css";

export const revalidate = 3600;

const title = "Sua trajetória na capa da Revista Empreende";
const description = "Capa e matéria escrita por jornalista, com a sua aprovação antes da publicação. Pagamento único.";

// Fora do Google e do sitemap: a página é acessada só por link direto ou anúncio.
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: {
    title,
    description,
    url: "https://www.monatiza.com/capa",
    siteName: "Revista Empreende Brazil",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/capa/compartilhar.jpg", width: 1200, height: 630, alt: "Capas da Revista Empreende" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/capa/compartilhar.jpg"] },
};

// "light" é a cor da luz do fundo quando a capa está na frente.
const COVERS: Cover[] = [
  { file: "monia-carolina", name: "Monia Carolina", light: "#b48a63" },
  { file: "carlos-wizard", name: "Carlos Wizard", light: "#2f5fae" },
  { file: "marina-elaine", name: "Marina Elaine Pereira", light: "#a58b62" },
  { file: "jose-roberto-marques", name: "José Roberto Marques", light: "#4a5fa8" },
  { file: "priscila-lima", name: "Priscila Lima", light: "#8c98b8" },
  { file: "thiago-concer", name: "Thiago Concer", light: "#6a62b0" },
  { file: "ana-paula-guimaraes", name: "Ana Paula Guimarães", light: "#b0553c" },
];

const PLATFORMS = ["Amazon", "Apple Books", "Google Play", "Google News", "Rakuten Kobo", "Scribd", "Issuu"];

const STEPS = [
  ["Pagamento", "Você paga pelo Stripe e recebe na hora o link do formulário, na tela e por e-mail."],
  ["Formulário e entrevista", "Você conta sua trajetória e envia a foto. Um jornalista da equipe fala com você para completar as informações."],
  ["Revisão", "Capa, texto e layout vão para você revisar. Nada é publicado sem a sua aprovação."],
  ["Publicação", "A edição entra nas plataformas e você recebe o PDF e os links."],
];

const QUOTES = [
  {
    text: "O artigo retratou minha trajetória com fidelidade e cuidado. O material ficou profissional e hoje faz parte da forma como apresento meu trabalho.",
    name: "Dr. Rodolfo Carneiro",
    role: "Cirurgia da coluna, edição 83",
    cover: "rodolfo-carneiro",
  },
  {
    text: "O jornalista compreendeu minha trajetória com precisão. O texto ficou bem escrito e organizado, e passou a integrar minha apresentação profissional no LinkedIn.",
    name: "Dra. Juliana Lopes",
    role: "Saúde da mulher, edição 127",
    cover: "juliana-lopes",
  },
  {
    text: "Utilizo a edição em apresentações e materiais de divulgação. É um registro profissional que ajuda a contar minha história de forma clara.",
    name: "Dra. Glauce Casaes",
    role: "Ginecologista, edição 124",
  },
  {
    text: "O processo foi conduzido com atenção e tranquilidade. O resultado tem boa qualidade editorial e segue disponível para consulta e compartilhamento.",
    name: "Dra. Vera Lúcia Oliveira",
    role: "Pediatra, edição 53",
  },
];

const ASK = whatsapp("Olá! Quero saber mais sobre a capa da Revista Empreende.");

export default async function CapaPage() {
  const methods = await paymentMethodsText();

  const FAQ = [
    ["Preciso ter uma foto profissional?", "Uma foto profissional dá o melhor resultado na capa. Se você não tiver, a equipe orienta sobre o que serve e faz os ajustes possíveis."],
    ["Posso revisar antes de publicar?", "Sim. Você recebe capa, texto e layout para revisar, e a edição só sai com a sua aprovação."],
    ["Qual é o prazo?", "A produção costuma levar de 14 a 48 horas após a confirmação, contando o tempo da sua revisão."],
    ["Por quanto tempo a edição fica disponível?", "Ela permanece nas plataformas em que foi publicada e pode ser consultada e compartilhada quando você quiser."],
    ["Quais são as formas de pagamento?", `Pagamento único por ${methods}, processado pelo Stripe. Não há mensalidade nem renovação.`],
    ["E se a edição não for entregue?", "Você recebe de volta o valor integral, conforme a garantia de reembolso."],
  ];

  return (
    <main>
      <Motion />
      <header className={s.top}>
        <span className={s.brand}>Empreende</span>
        <nav aria-label="Nesta página">
          <a href="#simular">Simular capa</a>
          <a href="#processo">Processo</a>
          <a href="#duvidas">Dúvidas</a>
        </nav>
        <a href={ASK} target="_blank" rel="noopener noreferrer" className={s.topLink}>
          WhatsApp
        </a>
      </header>

      <section className={s.hero} data-hero>
        <div className={s.heroText}>
          <h1 className={s.h1}>{title}</h1>
          <p className={s.lead}>Um jornalista escreve a matéria, a equipe monta a capa e você aprova tudo antes de publicar.</p>
          <div className={s.heroCta}>
            <a href="#participar" className={s.buy}>
              Participar por {CAPA_PRICE_LABEL}
            </a>
            <a href="#simular" className={s.ghost}>
              Simular minha capa
            </a>
          </div>
        </div>
        <Coverflow covers={COVERS} />
      </section>

      <div className={s.marquee}>
        <p className={s.srOnly}>Plataformas de distribuição: {PLATFORMS.join(", ")}.</p>
        <div aria-hidden="true">
          {[0, 1, 2, 3].map((k) => (
            <ul key={k}>
              {PLATFORMS.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <section className={s.section}>
        <dl className={s.stats} data-rev>
          <div>
            <dt>Ano de fundação</dt>
            <dd data-count="2018">2018</dd>
          </div>
          <div>
            <dt>Edições publicadas</dt>
            <dd>
              +<span data-count="135">135</span>
            </dd>
          </div>
          <div>
            <dt>Plataformas de leitura</dt>
            <dd>
              +<span data-count="120">120</span>
            </dd>
          </div>
          <div>
            <dt>Seguidores no Instagram</dt>
            <dd>
              <span data-count="91">91</span> mil
            </dd>
          </div>
        </dl>
      </section>

      <section id="simular" className={s.section}>
        <CoverMaker />
      </section>

      <section className={s.section}>
        <h2 className={s.h2} data-rev>
          O que você recebe
        </h2>
        <div className={s.bento}>
          <article className={s.bCover} data-rev data-spot>
            <div className={s.fan} aria-hidden="true">
              {["priscila-lima", "thiago-concer", "marina-elaine"].map((f) => (
                <Image key={f} src={`/capa/${f}.webp`} alt="" width={900} height={1273} sizes="220px" />
              ))}
            </div>
            <h3>Capa da edição</h3>
            <p>Sua foto em destaque, tratada e composta no padrão visual da revista.</p>
          </article>
          <article className={s.bText} data-rev data-spot>
            <div className={s.writing} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <h3>Matéria escrita por jornalista</h3>
            <p>Texto feito a partir de uma conversa sobre a sua trajetória e a sua área.</p>
          </article>
          <article data-rev data-spot>
            <div className={s.search} aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              <span>Seu nome</span>
            </div>
            <h3>Presença nas buscas</h3>
            <p>A publicação é indexada no Google News e pode ser encontrada por quem pesquisa você.</p>
          </article>
          <article data-rev data-spot>
            <div className={s.orbit} aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <h3>Distribuição digital</h3>
            <p>Amazon, Apple Books, Google Play, Rakuten Kobo e outras plataformas.</p>
          </article>
          <article data-rev data-spot>
            <div className={s.pages} aria-hidden="true">
              <i />
              <i />
              <i>PDF</i>
            </div>
            <h3>Arquivo em PDF</h3>
            <p>A edição completa para o LinkedIn, propostas e apresentações.</p>
          </article>
        </div>
      </section>

      <section id="processo" className={s.section}>
        <div className={s.process}>
          <h2 className={s.h2} data-rev>
            Do pagamento à publicação
          </h2>
          <ol className={s.steps} data-line>
            {STEPS.map(([t, d]) => (
              <li key={t} data-step>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={s.section}>
        <h2 className={s.h2} data-rev>
          Quem já participou
        </h2>
        <div className={s.quotes}>
          {QUOTES.map((q) => (
            <figure key={q.name} data-rev data-spot>
              <blockquote>{q.text}</blockquote>
              <figcaption>
                {q.cover ? (
                  <Image src={`/capa/${q.cover}.webp`} alt={`Capa da Revista Empreende com ${q.name}`} width={900} height={1273} sizes="80px" />
                ) : null}
                <span>
                  <b>{q.name}</b>
                  {q.role}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={s.section}>
        <div className={s.insta} data-rev>
          <div>
            <h2 className={s.h2}>Acompanhe a revista no Instagram</h2>
            <p className={s.body}>
              Fundada em 2018, em Ribeirão Preto (SP), a Empreende publica histórias de empresários, médicos, advogados e especialistas. As edições
              recentes saem no perfil.
            </p>
            <a href="https://instagram.com/empreendebrasiil" target="_blank" rel="noopener noreferrer" className={s.igBtn}>
              @empreendebrasiil
            </a>
          </div>
          <div className={s.phoneWrap}>
            <div className={s.phone}>
              <Image src="/capa/instagram.webp" alt="Perfil da Revista Empreende no Instagram" width={720} height={1496} sizes="280px" />
            </div>
          </div>
        </div>
      </section>

      <section id="participar" className={s.section}>
        <div className={s.offer} data-rev>
          <div>
            <h2 className={s.h2}>Participar da próxima edição</h2>
            <ul className={s.checks}>
              {["Capa com a sua foto", "Matéria escrita por jornalista", "Revisão e aprovação antes de publicar", "Distribuição digital e PDF da edição"].map((t) => (
                <li key={t}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className={s.pay}>
            <p className={s.price}>{CAPA_PRICE_LABEL}</p>
            <p>Pagamento único por {methods}. Sem mensalidade.</p>
            <PayButton />
            <a href={ASK} target="_blank" rel="noopener noreferrer" className={s.ghost}>
              Tirar dúvidas no WhatsApp
            </a>
            <p className={s.small}>Pagamento processado pelo Stripe. Se a edição não for entregue, devolvemos o valor integral.</p>
          </div>
        </div>
      </section>

      <section id="duvidas" className={s.section}>
        <div className={s.process}>
          <h2 className={s.h2} data-rev>
            Perguntas frequentes
          </h2>
          <div className={s.faq} data-rev>
            {FAQ.map(([q, a]) => (
              <details key={q} name="faq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <p>© {new Date().getFullYear()} Revista Empreende Brazil, uma publicação Monatiza. Ribeirão Preto, SP.</p>
        <p>
          <a href="/termos">Termos de uso</a>
          <a href="/privacy">Privacidade</a>
        </p>
      </footer>

      <div className={s.bar} data-bar>
        <span>{CAPA_PRICE_LABEL}</span>
        <a href="#participar" className={s.buy}>
          Participar
        </a>
      </div>
    </main>
  );
}
