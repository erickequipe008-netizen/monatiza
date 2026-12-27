import type { Metadata } from "next";
import Link from "next/link";
import Catalog from "@/components/escola/Catalog";
import { StudentDrawing } from "@/components/escola/Drawings";
import Plans from "@/components/escola/Plans";
import { PanelPreview, PhonePreview, samplesOf } from "@/components/escola/Preview";
import Themes from "@/components/escola/Themes";
import { publicCourses } from "@/lib/schoolServer";
import { brl, SCHOOL_PLANS } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/support";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Escola de Negócios",
  description: "Cursos de negócios, inteligência artificial, tecnologia e saúde em vídeo e PDF, com a Monatiza. Veja os temas, as aulas e como funciona.",
  alternates: { canonical: `${SITE_URL}/escola` },
};

const FAQ = [
  {
    q: "Preciso ter experiência ou empresa aberta?",
    a: "Não. Cada curso explica do que trata na própria página, com a lista de aulas, para você escolher por onde começar.",
  },
  {
    q: "Como assisto às aulas?",
    a: "Pelo navegador, no celular ou no computador. Você entra com e-mail e senha e continua de onde parou em qualquer aparelho.",
  },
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

const STEPS = [
  { title: "Crie sua conta", text: "Você precisa só de nome, e-mail e senha. Quem já tem conta na Monatiza usa a mesma." },
  { title: "Escolha por onde começar", text: "Veja os cursos por tema e confira a lista de aulas de cada um antes de decidir." },
  { title: "Assista e acompanhe", text: "Marque as aulas concluídas e retome do ponto certo, no celular ou no computador." },
];

const AUDIENCE = [
  { title: "Quem tem um negócio", text: "Dono de loja, prestador de serviço ou autônomo que resolve tudo e quer método para vender e se organizar." },
  { title: "Quem está começando", text: "Quem tem uma ideia e quer entender custos, clientes e ferramentas antes de investir." },
  { title: "Quem trabalha em empresa", text: "Profissional que quer usar tecnologia e IA para render mais e assumir novas funções." },
  { title: "Quem gosta de aprender", text: "Leitor que acompanha o noticiário e quer ir além da manchete, com calma e em profundidade." },
];

const INCLUDED = [
  { title: "Aulas em vídeo", text: "Divididas por módulos, para assistir em ordem ou ir direto ao que interessa." },
  { title: "Material em PDF", text: "Apostilas e guias para ler na tela ou baixar." },
  { title: "Progresso salvo", text: "Cada aula concluída fica registrada na sua conta." },
  { title: "Cursos novos", text: "O que entrar no plano enquanto ele estiver ativo já fica liberado para você." },
];

const h2 = "text-[36px] text-balance md:text-[56px]";
const wrap = "mx-auto max-w-[1200px] px-5 md:px-8";

export default async function EscolaPage() {
  const courses = await publicCourses().catch(() => []);
  const samples = samplesOf(courses);
  return (
    <main className="bg-white">
      {/* abertura */}
      <section className="overflow-hidden bg-black text-white">
        <div className={`${wrap} pt-14 text-center md:pt-24`}>
          <h1 className="mx-auto max-w-[17ch] text-[42px] text-balance md:text-[82px]">Aprenda negócios com quem acompanha o mercado todo dia</h1>
          <p className="mx-auto mt-6 max-w-[58ch] text-[17px] leading-[1.55] text-white/80 md:text-[20px]">
            A Escola de Negócios da Monatiza reúne aulas em vídeo e material em PDF sobre negócios, inteligência artificial, tecnologia e saúde, em linguagem direta.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <a href={courses.length ? "#cursos" : "#temas"} className="inline-flex h-[52px] items-center rounded-xl bg-white px-8 text-[16px] font-semibold text-black transition-colors hover:bg-[#DCDCE2]">
              Conhecer os cursos
            </a>
            <Link href="/aluno/entrar" className="text-[16px] font-medium underline underline-offset-4">Já sou aluno</Link>
          </div>
          <div className="relative mx-auto mt-14 max-w-[1040px] text-left md:mt-20">
            <PanelPreview samples={samples} className="esc-tilt -mb-5 max-md:w-[165%] md:-mb-14" />
            <PhonePreview sample={samples[0]} className="esc-slide absolute -bottom-16 right-0 w-[36%] max-w-[230px] md:-right-10 md:w-[21%]" />
          </div>
        </div>
      </section>

      {/* temas */}
      <section id="temas" className="scroll-mt-[120px] bg-[#F0F0F3] py-16 md:py-28">
        <div className={wrap}>
          <h2 className={h2}>O que você vai aprender</h2>
          <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[#55555D] md:text-[19px]">
            Quatro temas que se encontram no dia a dia de quem trabalha: vender, organizar, usar a tecnologia a favor e cuidar de si.
          </p>
          <Themes />
        </div>
      </section>

      {courses.length > 0 && <div className={wrap}><Catalog courses={courses} /></div>}

      {/* como funciona */}
      <section className="bg-[#F0F0F3] py-16 md:py-28">
        <div className={`${wrap} grid items-center gap-12 md:grid-cols-[1fr_1.05fr] md:gap-20`}>
          <div className="flex items-end justify-center overflow-hidden rounded-[28px] bg-black pt-12 md:h-[600px]">
            <PhonePreview sample={samples[1]} className="-mb-24 w-[62%] max-w-[300px]" />
          </div>
          <div>
            <h2 className={h2}>Do cadastro à primeira aula em poucos minutos</h2>
            <ol className="mt-9 space-y-7">
              {STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[44px_1fr] gap-4">
                  <span className="esc-display flex h-11 w-11 items-center justify-center rounded-full bg-black text-[20px] text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-[19px] font-semibold">{s.title}</h3>
                    <p className="mt-1 max-w-[48ch] text-[16px] leading-relaxed text-[#55555D]">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* para quem é */}
      <section className="py-16 md:py-28">
        <div className={`${wrap} grid gap-10 md:grid-cols-[1fr_1.5fr] md:gap-20`}>
          <h2 className={h2}>Para quem é a Escola</h2>
          <dl className="grid gap-x-12 gap-y-9 sm:grid-cols-2">
            {AUDIENCE.map((x) => (
              <div key={x.title}>
                <dt className="text-[19px] font-semibold">{x.title}</dt>
                <dd className="mt-1.5 text-[16px] leading-relaxed text-[#55555D]">{x.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* incluído */}
      <section className="overflow-hidden bg-black text-white">
        <div className={`${wrap} grid gap-12 pt-16 md:grid-cols-[1.2fr_1fr] md:gap-16 md:pt-28`}>
          <div className="md:pb-28">
            <h2 className={h2}>Tudo o que vem junto</h2>
            <dl className="mt-9 grid gap-x-12 gap-y-8 sm:grid-cols-2">
              {INCLUDED.map((x) => (
                <div key={x.title}>
                  <dt className="text-[19px] font-semibold">{x.title}</dt>
                  <dd className="mt-1.5 text-[16px] leading-relaxed text-white/75">{x.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex items-end justify-center rounded-t-[28px] bg-white pt-10">
            <StudentDrawing className="w-[86%] max-w-[430px]" />
          </div>
        </div>
      </section>

      {/* quem faz */}
      <section className="py-16 md:py-28">
        <div className={`${wrap} grid gap-8 md:grid-cols-[1fr_1.5fr] md:gap-20`}>
          <h2 className={h2}>Quem está por trás</h2>
          <div className="space-y-4 text-[17px] leading-relaxed text-[#55555D] md:text-[19px]">
            <p>A Monatiza é um portal brasileiro de notícias sobre negócios, inteligência artificial, tecnologia e economia.</p>
            <p>A Escola leva esse mesmo olhar para as aulas: o assunto explicado desde o começo, com contexto e exemplos do mercado brasileiro.</p>
            <Link href="/about" className="inline-block font-medium text-black underline underline-offset-4">Conheça a equipe da Monatiza</Link>
          </div>
        </div>
      </section>

      {/* planos */}
      <section id="planos" className="scroll-mt-[120px] bg-[#F0F0F3] py-16 md:py-28">
        <div className={`${wrap} max-w-[960px]`}>
          <h2 className={`${h2} text-center`}>Comece quando quiser</h2>
          <p className="mx-auto mb-9 mt-4 max-w-[52ch] text-center text-[17px] leading-relaxed text-[#55555D]">Os dois planos dão acesso às mesmas aulas. Muda só a forma de pagar.</p>
          <Plans />
        </div>
      </section>

      <section className="py-16 md:py-28">
        <div className={`${wrap} grid gap-8 md:grid-cols-[1fr_1.7fr] md:gap-16`}>
          <h2 className={h2}>Perguntas frequentes</h2>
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
