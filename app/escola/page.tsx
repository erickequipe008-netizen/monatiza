import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronDown, FileText, Play } from "lucide-react";
import Audience from "@/components/escola/Audience";
import Catalog from "@/components/escola/Catalog";
import Plans from "@/components/escola/Plans";
import { publicCourses, schoolCategories } from "@/lib/schoolServer";
import { brl, SCHOOL_PLANS, themePhoto } from "@/lib/school";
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

/** Texto do cartão de cada tema enquanto a categoria não tem descrição própria no admin. */
const TOPICS: Record<string, [string, string]> = {
  "Negócios": ["Vendas e finanças", "Gestão, marketing e atendimento"],
  "Inteligência Artificial": ["IA no dia a dia", "Textos, pesquisa e automação"],
  "Tecnologia": ["Ferramentas digitais", "Dados, segurança e tendências"],
  "Saúde": ["Hábitos e rotina", "Bem-estar e mercado do setor"],
};

const h2 = "text-[38px] text-balance md:text-[60px]";
const wrap = "mx-auto max-w-[1240px] px-5 md:px-8";
const lead = "text-[17px] leading-relaxed text-[#444746] md:text-[20px]";

export default async function EscolaPage() {
  const [courses, themes] = await Promise.all([publicCourses().catch(() => []), schoolCategories()]);
  return (
    <main className="bg-white">
      {/* abertura: foto em tela cheia */}
      <section className="relative isolate bg-[#173A4A] h-[calc(100svh-108px)] min-h-[640px] overflow-hidden text-white md:h-[calc(100vh-128px)] md:max-h-[920px]">
        <div className="absolute inset-0 -z-10 md:left-[34%] md:[mask-image:linear-gradient(to_right,transparent,#000_42%)]">
          <Image src="/escola/abertura.jpg" alt="Mulher de perfil, de olhos fechados, com a cidade ao entardecer ao fundo" fill priority sizes="(min-width: 768px) 66vw, 100vw" className="object-cover object-[62%_30%] md:object-[50%_33%]" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/15 to-black/35 md:hidden" />
        <div className={`${wrap} flex h-full flex-col pb-7 pt-10 md:justify-center md:pb-16 md:pt-0`}>
          <h1 className="max-w-[12ch] text-[48px] !leading-[0.98] md:text-[84px]">Aprenda o que move os negócios</h1>
          <p className="mt-5 max-w-[36ch] text-[17px] leading-[1.45] md:mt-7 md:text-[21px]">Aulas em vídeo e PDF da Escola de Negócios da Monatiza, para usar no trabalho e na sua empresa.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 md:mt-9">
            <a href={courses.length ? "#cursos" : "#temas"} className="inline-flex h-12 items-center rounded-full bg-[#1F1F1F] px-7 text-[15px] font-medium text-white transition-colors hover:bg-black md:h-14 md:px-9 md:text-[16px]">Conhecer os cursos</a>
            <Link href="/aluno/entrar" className="text-[15px] font-medium underline underline-offset-4 md:text-[16px]">Já sou aluno</Link>
          </div>
          {/* cartão da aula sobre a foto */}
          <div aria-hidden className="mt-auto flex w-full max-w-[380px] items-center gap-4 self-center rounded-[22px] bg-white p-4 text-[#1F1F1F] md:absolute md:bottom-12 md:right-[max(32px,calc(50vw-588px))] md:mt-0">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#D3E3FD] text-[#0B57D0]"><Play size={18} fill="currentColor" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">Continue de onde parou</span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#E1E3E1]"><span className="block h-full w-3/5 rounded-full bg-[#0B57D0]" /></span>
            </span>
            <span className="text-[14px] text-[#5F6368]">60%</span>
          </div>
        </div>
      </section>

      {/* temas */}
      <section id="temas" className="scroll-mt-[110px] py-20 md:py-32">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>Escolha o que quer aprender</h2>
          <p className={`${lead} mx-auto mt-4 max-w-[52ch] text-center`}>Vender, organizar, usar a tecnologia a favor e cuidar de si. O que faz diferença na vida de quem trabalha.</p>
        </div>
        <ul className="mx-auto mt-10 flex max-w-[1240px] snap-x snap-mandatory gap-4 overflow-x-auto px-5 [scrollbar-width:none] md:mt-14 md:grid md:grid-cols-4 md:gap-5 md:px-8 [&::-webkit-scrollbar]:hidden">
          {themes.map((t) => (
            <li key={t.name} className="group relative aspect-[3/4.6] w-[74vw] max-w-[320px] shrink-0 snap-center overflow-hidden rounded-[28px] md:w-auto md:max-w-none">
              {t.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <Image src={themePhoto(t.name)} alt="" fill sizes="(min-width: 768px) 300px, 74vw" className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/5 to-black/20" />
              <h3 className="esc-display absolute inset-x-0 top-0 p-6 text-[30px] text-white">{t.name}</h3>
              {(t.description || TOPICS[t.name]) && (
                <div className="absolute inset-x-3 bottom-3 rounded-[18px] bg-white px-4 py-3.5">
                  {!t.description && <p className="text-[15px] font-medium">{TOPICS[t.name][0]}</p>}
                  <p className="mt-0.5 line-clamp-4 text-[13.5px] leading-snug text-[#5F6368]">{t.description || TOPICS[t.name][1]}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* a escola no celular */}
      <section className="relative isolate overflow-hidden bg-black pt-20 text-center text-white md:pt-32">
        <div className={wrap}>
          <h2 className={h2}>A aula vai com você</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-[17px] leading-relaxed text-white/75 md:text-[20px]">Comece no computador e termine no celular. Seu progresso fica salvo na conta.</p>
          <Link href="/aluno/cadastro" className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-7 text-[15px] font-medium text-[#1F1F1F] transition-colors hover:bg-[#E1E3E1]">Criar conta</Link>
        </div>
        <div className="esc-luz absolute inset-x-0 bottom-0 -z-10 mx-auto h-[70%] max-w-[1100px] opacity-55 blur-[90px]" />
        <div aria-hidden className="esc-celular mx-auto mt-14 w-[82%] max-w-[420px] md:mt-20">
          <div className="-mb-24 rounded-[54px] border-[3px] border-white/25 bg-[#0E0E0F] p-3 text-left">
            <div className="overflow-hidden rounded-[42px] bg-[#131314]">
              <div className="relative aspect-[4/3]">
                <Image src={themePhoto("Negócios", 3)} alt="" fill sizes="420px" className="object-cover" />
                <span className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-white text-[#1F1F1F]"><Play size={24} fill="currentColor" /></span>
              </div>
              <div className="p-6">
                <p className="text-[21px] font-medium">Finanças para começar</p>
                <p className="mt-1 text-[14px] text-white/60">Aula 2 de 5</p>
                <ul className="mt-5 space-y-2 pb-16 text-[15px]">
                  {[["Por onde começar", Check], ["Separando as contas", Play], ["Planilha de caixa", FileText], ["Preço de venda", Play]].map(([t, Icon], i) => {
                    const I = Icon as typeof Play;
                    return (
                      <li key={String(t)} className={`flex items-center gap-3.5 rounded-2xl px-4 py-3.5 ${i === 1 ? "bg-white/12" : "text-white/70"}`}><I size={17} /> {String(t)}</li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {courses.length > 0 && <Catalog courses={courses} />}

      <section className={`bg-white ${courses.length ? "pb-20 md:pb-32" : "py-20 md:py-32"}`}>
        <div className={wrap}><Audience /></div>
      </section>

      {/* planos */}
      <section id="planos" className="scroll-mt-[110px] pb-20 md:pb-32">
        <div className={wrap}>
          <h2 className={`${h2} mb-9 text-center md:mb-14`}>Um plano, a escola inteira</h2>
          <Plans />
        </div>
      </section>

      <section className="pb-20 md:pb-32">
        <div className={`${wrap} !max-w-[860px]`}>
          <h2 className={`${h2} mb-8 text-center md:mb-12`}>Perguntas frequentes</h2>
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-[#E1E3E1]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[66ch] pb-6 text-[16px] leading-relaxed text-[#444746]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
