import type { Metadata } from "next";
import Link from "next/link";
import Catalog from "@/components/escola/Catalog";
import Plans from "@/components/escola/Plans";
import { publicCourses } from "@/lib/schoolServer";
import { brl, SCHOOL_PLANS } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/support";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Escola de Negócios",
  description: "Cursos de negócios, inteligência artificial, tecnologia e saúde em vídeo e PDF. Plano mensal ou anual com acesso às aulas da Monatiza.",
  alternates: { canonical: `${SITE_URL}/escola` },
};

const FAQ = [
  {
    q: "O que está incluído no plano?",
    a: "Todos os cursos marcados como parte do plano, inclusive os que forem publicados enquanto ele estiver ativo. Alguns cursos são vendidos à parte, com o preço na página de cada um.",
  },
  {
    q: "Qual a diferença entre o mensal e o anual?",
    a: `As aulas são as mesmas. O mensal cobra ${brl(SCHOOL_PLANS.mensal.charge)} no cartão todo mês. O anual é um pagamento de ${brl(SCHOOL_PLANS.anual.charge)}, no cartão ou no Pix, vale 12 meses e não renova sozinho.`,
  },
  {
    q: "Como cancelo o plano mensal?",
    a: "No painel do aluno, em Conta. Você continua com acesso até o fim do período que já pagou e não é cobrado de novo.",
  },
  {
    q: "E se eu me arrepender da compra?",
    a: `Você tem 7 dias após o pagamento para desistir e receber o valor de volta. Escreva para ${SUPPORT_EMAIL} com o e-mail da sua conta.`,
  },
  {
    q: "Já tenho conta na Monatiza. Preciso de outra?",
    a: "Não. Entre com o mesmo e-mail e senha.",
  },
];

export default async function EscolaPage() {
  const courses = await publicCourses().catch(() => []);
  return (
    <main>
      <Catalog
        courses={courses}
        intro={
          <>
            <h1 className="text-[42px] font-bold leading-[1] tracking-[-0.035em] text-balance md:text-[68px]">Escola de Negócios</h1>
            <p className="mt-6 max-w-[30ch] text-[19px] leading-[1.45] text-white/85 md:text-[22px]">
              Aulas em vídeo e PDF para usar no trabalho e na sua empresa.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a href="#planos" className="inline-flex h-[52px] items-center rounded-md bg-[#FFD84A] px-7 text-[16px] font-semibold text-[#14211D] transition-colors hover:bg-white">
                Ver planos
              </a>
              <Link href="/aluno/entrar" className="text-[16px] font-medium underline underline-offset-4">
                Já sou aluno
              </Link>
            </div>
          </>
        }
      />

      <section id="planos" className="scroll-mt-[130px] bg-white">
        <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-16 md:px-8 md:pb-24 md:pt-20">
          <h2 className="mb-8 text-[30px] font-bold tracking-[-0.025em] md:mb-10 md:text-[40px]">Planos</h2>
          <Plans />
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-5 pb-20 md:grid-cols-[1fr_2fr] md:px-8 md:pb-28">
          <h2 className="text-[30px] font-bold leading-[1.05] tracking-[-0.025em] md:text-[40px]">Perguntas frequentes</h2>
          <div>
            {FAQ.map((f) => (
              <details key={f.q} className="group border-b border-[#DDE4E1] first:border-t">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="text-[24px] font-normal leading-none group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[62ch] pb-6 text-[16px] leading-relaxed text-[#46534E]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
