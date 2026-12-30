import type { Metadata } from "next";
import Image from "next/image";
import CoverMaker from "@/components/capa/CoverMaker";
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

const COVERS = [
  ["priscila-lima", "Priscila Lima"],
  ["jose-roberto-marques", "José Roberto Marques"],
  ["marina-elaine", "Marina Elaine Pereira"],
  ["carlos-wizard", "Carlos Wizard"],
  ["monia-carolina", "Monia Carolina"],
  ["thiago-concer", "Thiago Concer"],
  ["ana-paula-guimaraes", "Ana Paula Guimarães"],
];

const INCLUDED = [
  ["Capa da edição", "Sua foto em destaque, tratada e composta no padrão visual da revista."],
  ["Matéria escrita por jornalista", "Texto feito a partir de uma conversa sobre a sua trajetória e a sua área."],
  ["Distribuição digital", "Amazon, Apple Books, Google Play, Rakuten Kobo e outras plataformas de leitura."],
  ["Presença nas buscas", "A publicação é indexada no Google News e pode ser encontrada por quem pesquisa o seu nome."],
  ["Arquivo em PDF", "A edição completa para usar no LinkedIn, em propostas e em apresentações."],
];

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
      <header className={s.top}>
        <span className={s.brand}>Empreende</span>
        <a href={ASK} target="_blank" rel="noopener noreferrer" className={s.topLink}>
          Falar no WhatsApp
        </a>
      </header>

      <section className={s.hero}>
        <div className={s.heroText}>
          <h1 className={s.h1}>{title}</h1>
          <p className={s.lead}>
            Um jornalista escreve a matéria, a equipe monta a capa e você aprova tudo antes de publicar. A edição sai na Amazon, no Apple Books e em
            outras plataformas.
          </p>
          <div className={s.heroCta}>
            <a href="#participar" className={s.buy}>
              Participar por {CAPA_PRICE_LABEL}
            </a>
            <a href="#simular" className={s.textLink}>
              Simular a minha capa
            </a>
          </div>
        </div>
        <ul className={s.stand} aria-label="Capas já publicadas">
          {COVERS.map(([file, name], i) => (
            <li key={file} style={{ "--i": Math.abs(i - 3) } as React.CSSProperties}>
              <Image
                src={`/capa/${file}.webp`}
                alt={`Capa da Revista Empreende com ${name}`}
                width={900}
                height={1273}
                sizes="(max-width: 767px) 56vw, 20vw"
                loading="eager"
                fetchPriority={i === 3 ? "high" : "auto"}
              />
            </li>
          ))}
        </ul>
      </section>

      <section id="simular" className={s.section}>
        <CoverMaker />
      </section>

      <section className={`${s.section} ${s.white}`}>
        <div className={s.split}>
          <h2 className={s.h2}>O que você recebe</h2>
          <dl className={s.list}>
            {INCLUDED.map(([t, d]) => (
              <div key={t}>
                <dt>{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.inner}>
          <h2 className={s.h2}>Do pagamento à publicação</h2>
          <ol className={s.steps}>
            {STEPS.map(([t, d]) => (
              <li key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${s.section} ${s.white}`}>
        <div className={s.inner}>
          <h2 className={s.h2}>Quem já participou</h2>
          <div className={s.quotes}>
            {QUOTES.map((q) => (
              <figure key={q.name} className={q.cover ? s.quoteCover : s.quote}>
                {q.cover && (
                  <Image src={`/capa/${q.cover}.webp`} alt={`Capa da Revista Empreende com ${q.name}`} width={900} height={1273} sizes="(max-width: 767px) 40vw, 220px" />
                )}
                <div>
                  <blockquote>{q.text}</blockquote>
                  <figcaption>
                    <b>{q.name}</b>
                    {q.role}
                  </figcaption>
                </div>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.split}>
          <h2 className={s.h2}>A revista</h2>
          <div className={s.about}>
            <p>
              A Revista Empreende Brazil foi fundada em 2018, em Ribeirão Preto (SP), e já publicou mais de 135 edições com empresários, médicos,
              advogados e especialistas de diferentes setores.
            </p>
            <p>
              No Instagram, o perfil{" "}
              <a href="https://instagram.com/empreendebrasiil" target="_blank" rel="noopener noreferrer">
                @empreendebrasiil
              </a>{" "}
              tem mais de 91 mil seguidores e divulga as edições recentes.
            </p>
          </div>
        </div>
      </section>

      <section id="participar" className={s.offer}>
        <div className={s.offerInner}>
          <div>
            <h2 className={s.h2}>Participar da próxima edição</h2>
            <p>Capa, matéria, distribuição digital e PDF. Você aprova tudo antes da publicação.</p>
          </div>
          <div className={s.pay}>
            <p className={s.price}>{CAPA_PRICE_LABEL}</p>
            <p>Pagamento único por {methods}. Sem mensalidade.</p>
            <PayButton />
            <a href={ASK} target="_blank" rel="noopener noreferrer" className={s.ask}>
              Tirar dúvidas no WhatsApp
            </a>
            <p className={s.small}>Pagamento processado pelo Stripe. Se a edição não for entregue, devolvemos o valor integral.</p>
          </div>
        </div>
      </section>

      <section className={`${s.section} ${s.white}`}>
        <div className={s.split}>
          <h2 className={s.h2}>Perguntas frequentes</h2>
          <div className={s.faq}>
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
    </main>
  );
}
