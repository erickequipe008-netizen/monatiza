import type { Metadata } from "next";
import Link from "next/link";
import Catalog from "@/components/escola/Catalog";
import { StudentDrawing } from "@/components/escola/Drawings";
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
    <main className="mx-auto max-w-[1320px] px-4 pb-8 pt-4 md:px-6 md:pb-12 md:pt-6">
      <section className="grid overflow-hidden rounded-[28px] bg-white md:grid-cols-[1.25fr_1fr]">
        <div className="p-7 pb-0 md:py-20 md:pl-14 md:pr-0">
          <h1 className="text-[54px] !leading-[0.95] md:text-[104px]">Escola de Negócios</h1>
          <p className="mt-5 max-w-[32ch] text-[18px] leading-[1.45] text-[#55555D] md:text-[22px]">Aulas em vídeo e PDF para usar no trabalho e na sua empresa.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <a href="#planos" className="inline-flex h-14 items-center rounded-xl bg-black px-8 text-[17px] font-semibold text-white transition-colors hover:bg-[#2B2B30]">
              Ver planos
            </a>
            <Link href="/aluno/entrar" className="text-[17px] font-medium underline underline-offset-4">
              Já sou aluno
            </Link>
          </div>
        </div>
        <StudentDrawing className="mt-8 w-[82%] self-end justify-self-center md:mt-0 md:w-full" />
      </section>

      <Catalog courses={courses} />

      <section id="planos" className="mt-4 scroll-mt-[140px] rounded-[28px] bg-white p-6 md:mt-5 md:p-12">
        <h2 className="mb-7 text-[38px] md:text-[56px]">Planos</h2>
        <Plans />
      </section>

      <section className="mt-4 grid gap-6 rounded-[28px] bg-white p-6 md:mt-5 md:grid-cols-[1fr_1.8fr] md:p-12">
        <h2 className="text-[38px] md:text-[56px]">Perguntas frequentes</h2>
        <div>
          <div className="space-y-2.5">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl bg-[#F4F4F6] px-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="text-[24px] font-normal leading-none group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[62ch] pb-5 text-[16px] leading-relaxed text-[#55555D]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
