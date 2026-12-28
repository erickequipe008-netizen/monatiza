import Link from "next/link";
import { NEWSROOM, NEWSROOM_SLUG, TEAM_AUTHORS, slugify } from "@/lib/authors";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Sobre a Monatiza",
  description:
    "A Monatiza é um projeto editorial do Grupo Monatiza, com atualização permanente, que disponibiliza notícias e outras informações em português.",
  alternates: { canonical: `${SITE_URL}/about` },
};

export default function SobrePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Sobre a Monatiza", path: "/about" }]} />
      <main className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-neutral-900 mb-8">
          Sobre a Monatiza
        </h1>

        <div className="space-y-5 text-[1.05rem] leading-relaxed text-neutral-800">
          <p>
            A Monatiza é um projeto editorial do Grupo Monatiza, acessível através do
            endereço{" "}
            <a
              href="https://www.monatiza.com"
              className="text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
            >
              www.monatiza.com
            </a>
            , com atualização permanente, que disponibiliza notícias e outras
            informações úteis em português.
          </p>

          <p>
            A Monatiza é uma publicação pluralista, independente, isenta,
            rigorosa e objetiva.
          </p>

          <p>
            A Monatiza compromete-se a respeitar a privacidade dos cidadãos,
            recusando a devassa de fatos da vida pessoal e familiar, bem como
            a respeitar a legislação aplicável em vigor.
          </p>

          <p>
            A Monatiza diferencia claramente os conteúdos informativos dos
            opinativos, reservando-se o direito de emitir considerações sobre
            todas as notícias, em editorial, nos termos da legislação
            aplicável em vigor.
          </p>

          <p>
            A Monatiza fomenta a interatividade com os leitores, promovendo a
            sua participação, de acordo com os direitos e deveres inerentes à
            liberdade de expressão e ao direito de informar. A Monatiza
            reserva-se o direito de filtrar essa participação, sempre que tal
            seja considerado necessário.
          </p>

          <h2 className="pt-4 text-xl font-bold text-neutral-900">Equipe</h2>
          <p>
            As matérias são assinadas pela{" "}
            <Link href={`/autor/${NEWSROOM_SLUG}`} className="text-neutral-900 underline underline-offset-2 hover:text-neutral-600">
              {NEWSROOM}
            </Link>{" "}
            e por jornalistas da equipe:
          </p>
          <ul className="flex flex-wrap gap-2">
            {TEAM_AUTHORS.map((n) => (
              <li key={n}>
                <Link
                  href={`/autor/${slugify(n)}`}
                  className="inline-flex rounded-full border border-neutral-200 px-3.5 py-1.5 text-[0.95rem] text-neutral-800 hover:border-neutral-900"
                >
                  {n}
                </Link>
              </li>
            ))}
          </ul>
          <p>
            Conheça também nossa{" "}
            <Link href="/editorial-policy" className="text-neutral-900 underline underline-offset-2 hover:text-neutral-600">
              Política Editorial
            </Link>
            .
          </p>

          <h2 className="pt-4 text-xl font-bold text-neutral-900">Empresa e contato</h2>
          <p>
            Grupo Monatiza — CNPJ 49.908.875/0001-85
            <br />
            E-mail:{" "}
            <a href="mailto:contato@monatiza.com" className="text-neutral-900 underline underline-offset-2 hover:text-neutral-600">
              contato@monatiza.com
            </a>
            {" · "}
            <Link href="/contact" className="text-neutral-900 underline underline-offset-2 hover:text-neutral-600">
              Fale conosco
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}