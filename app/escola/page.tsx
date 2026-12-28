import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, ChevronDown, ClipboardCheck, FileText, Layers, LayoutDashboard, PlayCircle } from "lucide-react";
import Cover from "@/components/escola/Cover";
import Prices, { signup } from "@/components/escola/Prices";
import Tela from "@/components/escola/Telas";
import Tour from "@/components/escola/Tour";
import TryProgress from "@/components/escola/TryProgress";
import { schoolCategories, showcase } from "@/lib/schoolServer";
import { plural, themePhoto, TRIAL_DAYS } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";
import { FAQ } from "./faq";

export const revalidate = 300;

const TITLE = "Escola de Negócios: cursos online de negócios, IA e tecnologia";
const DESCRIPTION = "Cursos online de negócios, inteligência artificial, tecnologia e saúde, com aulas em módulos, progresso salvo e painel do aluno. Comece com 7 dias grátis, sem cartão.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/escola` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/escola`, type: "website", locale: "pt_BR", siteName: "Monatiza", images: [{ url: `${SITE_URL}/escola/compartilhar.jpg`, width: 1200, height: 630, alt: "Pessoas estudando juntas em volta de uma mesa" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${SITE_URL}/escola/compartilhar.jpg`] },
};

/** Recursos que existem no painel. */
const RESOURCES = [
  [LayoutDashboard, "Painel do aluno", "Seus cursos, compras, certificados e dados da conta no mesmo lugar."],
  [Layers, "Cursos por módulos", "O conteúdo segue uma ordem, do primeiro assunto ao mais avançado."],
  [PlayCircle, "Continuidade", "Ao voltar, o curso abre na aula em que você parou."],
  [FileText, "Materiais complementares", "Arquivos de apoio para baixar, nos cursos que os oferecem."],
  [ClipboardCheck, "Avaliações", "Questões para conferir o que você aprendeu, quando fazem parte do curso."],
  [Award, "Certificados", "Emissão pelo painel nos cursos com essa opção."],
] as const;

const AREAS: Record<string, { photo: string; lead: string; text: string; topics: string[] }> = {
  "Negócios": { photo: "negocios-1", lead: "Gestão, empreendedorismo e desenvolvimento profissional.", text: "Para vender melhor, entender os números e organizar a rotina de quem tem ou quer ter uma empresa.", topics: ["Vendas", "Finanças", "Marketing", "Gestão empresarial", "Atendimento"] },
  "Inteligência Artificial": { photo: "ia-2", lead: "Tecnologia aplicada à produtividade e ao trabalho.", text: "Para usar ferramentas de IA em tarefas reais, com critério sobre o que pedir e o que conferir.", topics: ["Ferramentas de IA", "Criação de conteúdo", "Pesquisa", "Automação de tarefas", "Assistentes"] },
  "Tecnologia": { photo: "tecnologia-1", lead: "Conhecimentos digitais para acompanhar o mercado.", text: "Para escolher boas ferramentas, proteger informações e entender as mudanças que chegam ao trabalho.", topics: ["Ferramentas digitais", "Segurança", "Produtividade", "Dados", "Tendências"] },
  "Saúde": { photo: "saude-3", lead: "Conhecimento, bem-estar e desenvolvimento de hábitos.", text: "Para cuidar da rotina e conhecer melhor o mercado de saúde. Os cursos são informativos e não substituem orientação profissional.", topics: ["Rotina", "Qualidade de vida", "Bem-estar", "Mercado de saúde"] },
};

const PEOPLE = [
  ["Empreendedores", "Para quem administra uma empresa, presta serviços ou trabalha por conta própria. A área de Negócios trata de vendas, finanças e gestão; a de Inteligência Artificial ajuda a reduzir tarefas repetitivas."],
  ["Profissionais", "Para quem quer ampliar conhecimentos e assumir novas responsabilidades. IA e Tecnologia ajudam na produtividade; Negócios ajuda a entender as decisões da empresa."],
  ["Iniciantes", "Para quem está começando e prefere um caminho organizado. As aulas seguem uma ordem, e cada curso apresenta o conteúdo antes da primeira aula."],
  ["Interessados em tecnologia", "Para quem quer compreender ferramentas e tendências e colocá-las em uso, sem precisar trabalhar na área."],
];

const h2 = "text-[34px] text-balance !leading-[1.08] md:text-[52px]";
const wrap = "mx-auto max-w-[1240px] px-5 md:px-8";
const lead = "text-[17px] leading-relaxed text-[#444746] md:text-[19px]";
const btn = "inline-flex h-14 items-center justify-center gap-2.5 rounded-full px-7 text-[17px] font-medium transition-colors";
const blue = `${btn} bg-[#0B57D0] text-white hover:bg-[#0842A0]`;
const START = `Começar ${TRIAL_DAYS} dias grátis`;

export default async function EscolaPage() {
  const [{ courses, featured: f }, areas] = await Promise.all([showcase().catch(() => ({ courses: [], featured: null })), schoolCategories()]);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "EducationalOrganization", "@id": `${SITE_URL}/escola#escola`, name: "Escola de Negócios Monatiza", url: `${SITE_URL}/escola`, description: DESCRIPTION, parentOrganization: { "@type": "Organization", name: "Monatiza", url: SITE_URL } },
      { "@type": "FAQPage", mainEntity: FAQ.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    ],
  };
  return (
    <main className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />

      {/* 1. apresentação */}
      <section className="relative overflow-hidden lg:min-h-[min(760px,calc(100vh-128px))]">
        <div className={`${wrap} py-10 md:py-14 lg:flex lg:py-8 lg:min-h-[inherit] lg:items-center`}>
          <div className="lg:w-[45%]">
            <h1 className="text-[36px] text-balance !leading-[1.07] sm:text-[46px] lg:text-[42px] xl:text-[44px] 2xl:text-[54px]">Conhecimento para trabalhar melhor, empreender e acompanhar as mudanças do mercado</h1>
            <p className={`${lead} mt-6 max-w-[54ch]`}>A Escola de Negócios Monatiza reúne cursos de negócios, inteligência artificial, tecnologia e saúde em uma plataforma de aprendizagem. Estude no seu ritmo, acompanhe seu progresso e desenvolva habilidades para aplicar no trabalho e na sua empresa.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#areas" className={blue}>Conhecer os cursos</a>
              <a href="#planos" className={`${btn} bg-[#F0F4F9] hover:bg-[#E1E8F0]`}>Explorar os planos</a>
            </div>
            <p className="mt-6 text-[16px]">Já é aluno? <Link href="/aluno/entrar" className="font-medium underline underline-offset-4">Entrar no painel</Link></p>
          </div>
        </div>
        <div className="relative isolate h-[620px] overflow-hidden sm:h-[680px] lg:absolute lg:inset-y-0 lg:left-[52%] lg:right-0 lg:h-auto">
          <Image src="/escola/abertura.jpg" alt="Mulher de perfil, com a cidade ao entardecer ao fundo" fill priority sizes="(min-width: 1024px) 48vw, 100vw" className="-z-10 object-cover object-[50%_39%] lg:object-[50%_48%] 2xl:object-[50%_54%]" />
          {f && (
            <>
              <Tela view="curso" f={f} courses={courses} className="absolute left-[7%] top-[49%] 2xl:top-[58%] w-[112%] shadow-2xl max-lg:hidden" />
              <Tela view="curso" f={f} courses={courses} m className="absolute left-1/2 top-[52%] w-[270px] -translate-x-1/2 sm:w-[320px] lg:hidden" />
            </>
          )}
        </div>
      </section>

      {/* 2. a plataforma */}
      <section className="py-16 md:py-28">
        <div className={wrap}>
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-16">
            <h2 className={h2}>Um ambiente de aprendizagem pensado para acompanhar sua evolução</h2>
            <p className={`${lead} max-w-[58ch] lg:pt-2`}>Cada curso é dividido em módulos e aulas, em vídeo ou leitura. Você avança na sequência, marca o que concluiu e consulta os materiais complementares sempre que o curso os oferece.</p>
          </div>
          <div className={`mt-10 grid gap-10 md:mt-16 lg:gap-16 ${f?.modules[0].lessons.length ? "lg:grid-cols-2" : ""}`}>
            {!!f?.modules[0].lessons.length && <TryProgress f={f} />}
            <ul className="grid content-between gap-x-8 gap-y-7 sm:grid-cols-2">
              {RESOURCES.map(([Icon, t, x]) => (
                <li key={t}><Icon size={24} strokeWidth={1.6} className="text-[#0B57D0]" /><h3 className="mt-3 text-[18px] font-medium">{t}</h3><p className="mt-1 text-[16px] leading-relaxed text-[#444746]">{x}</p></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. áreas */}
      <section id="areas" className="scroll-mt-[110px] pb-16 md:pb-28">
        <div className={wrap}>
          <h2 className={`${h2} max-w-[18ch]`}>Quatro áreas para desenvolver conhecimento prático</h2>
          <ul className="mt-10 grid gap-x-10 gap-y-14 md:mt-14 md:grid-cols-2 md:gap-y-20">
            {areas.map((a, i) => {
              const d = AREAS[a.name];
              const list = courses.filter((c) => c.category === a.name);
              return (
                <li key={a.name} className={i % 2 ? "md:mt-20 md:-mb-20" : ""}>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[24px]">
                    {a.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <Image src={d ? `/escola/${d.photo}.jpg` : themePhoto(a.name)} alt="" fill sizes="(min-width: 768px) 580px, 100vw" className="object-cover" />
                    )}
                  </div>
                  <h3 className="mt-6 text-[28px] font-medium tracking-[-0.02em] md:text-[32px]">{a.name}</h3>
                  {d && <p className="mt-1.5 text-[18px] leading-snug">{d.lead}</p>}
                  <p className="mt-3 max-w-[54ch] text-[16px] leading-relaxed text-[#444746]">{a.description || d?.text}</p>
                  {d && <ul className="mt-4 flex flex-wrap gap-2">{d.topics.map((x) => <li key={x} className="rounded-full bg-[#F0F4F9] px-3.5 py-1.5 text-[15px]">{x}</li>)}</ul>}
                  {list.length > 0 && (
                    <Link href={signup(`/aluno/explorar?categoria=${encodeURIComponent(a.name)}`)} className="group mt-6 inline-flex min-h-11 items-center gap-2 text-[17px] font-medium text-[#0B57D0]">
                      Ver {plural(list.length, "curso disponível", "cursos disponíveis")} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 4. como funciona */}
      <section className="bg-[#F0F4F9] py-16 md:mt-10 md:py-28">
        <div className={wrap}>
          <h2 className={`${h2} max-w-[16ch]`}>Como funciona o aprendizado</h2>
          <ol className="mt-10 grid gap-10 sm:grid-cols-2 md:mt-14 lg:grid-cols-4 lg:gap-7">
            {[
              ["Escolha seu curso", "Veja os conteúdos disponíveis no painel e selecione o assunto que deseja estudar."],
              ["Acompanhe as aulas", "Siga os módulos na ordem, em vídeo ou leitura, e retome de onde parou."],
              ["Desenvolva seus conhecimentos", "Use os materiais complementares e responda às avaliações disponíveis em cada curso."],
              ["Acompanhe sua evolução", "Consulte o progresso no painel e emita o certificado nos cursos que oferecem essa opção."],
            ].map(([t, x], i) => (
              <li key={t}>
                <div aria-hidden className="flex h-[190px] items-center justify-center overflow-hidden rounded-[22px] bg-white p-5">
                  {i === 0 && (f ? <span className="flex w-full items-center gap-4"><Cover c={f.course} className="size-[104px] shrink-0 rounded-xl" /><span><span className="block text-[14px] text-[#5F6368]">{f.course.category}</span><span className="line-clamp-3 text-[16px] font-medium leading-snug">{f.course.title}</span></span></span> : <LayoutDashboard size={54} strokeWidth={1.2} />)}
                  {i === 1 && <span className="w-full space-y-2.5">{(f?.modules ?? []).slice(0, 3).map((m, k) => <span key={m.id} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[14.5px] leading-tight ${k ? "bg-[#F0F4F9]" : "bg-[#D3E3FD] font-medium"}`}><PlayCircle size={18} className="shrink-0" /><span className="line-clamp-1">{m.title}</span></span>)}</span>}
                  {i === 2 && <span className="w-full space-y-2.5 text-[15.5px]"><span className="flex items-center gap-3 rounded-xl bg-[#F0F4F9] px-4 py-4"><FileText size={20} /> Material de apoio</span><span className="flex items-center gap-3 rounded-xl bg-[#F0F4F9] px-4 py-4"><ClipboardCheck size={20} /> Avaliação do módulo</span></span>}
                  {i === 3 && <span className="w-full px-1"><span className="block text-[15.5px] font-medium">Progresso do curso</span><span className="mt-3 flex h-2.5 gap-1.5">{[0, 1, 2, 3].map((k) => <span key={k} className="flex-1 rounded-full bg-[#D5DCE5]" />)}</span><span className="mt-6 flex items-center gap-3 text-[15.5px]"><Award size={22} className="text-[#0B57D0]" /> Certificado ao concluir</span></span>}
                </div>
                <h3 className="mt-5 text-[20px] font-medium leading-snug">{i + 1}. {t}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-[#444746]">{x}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. o ambiente do aluno */}
      {f && (
        <section id="painel" className="scroll-mt-[108px] bg-[#131314] py-16 text-white md:py-28">
          <div className={wrap}>
            <div className="grid gap-5 lg:grid-cols-2 lg:gap-16">
              <h2 className={h2}>Sua área de estudos, organizada em um só lugar</h2>
              <p className="max-w-[56ch] text-[17px] leading-relaxed text-white/75 md:text-[19px] lg:pt-2">Conheça as telas que você usa depois de criar a conta. As imagens reproduzem o painel, com um curso publicado na Escola e o progresso de quem ainda vai começar.</p>
            </div>
            <Tour f={f} courses={courses} />
            <a href="#planos" className={`${btn} mt-10 bg-white text-[#1F1F1F] hover:bg-[#E1E3E1] max-sm:w-full md:mt-14`}>{START}</a>
          </div>
        </section>
      )}

      {/* 6. computador e celular */}
      <section className="overflow-hidden py-16 md:py-28">
        <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20`}>
          <div>
            <h2 className={h2}>Aprenda no seu ritmo, de onde estiver</h2>
            <p className={`${lead} mt-5`}>O painel abre no navegador do computador e do celular, sem instalar nada. O progresso fica vinculado à sua conta: assista a uma aula no trabalho e continue em casa, em outro aparelho.</p>
          </div>
          {f ? (
            <div className="relative pb-10">
              <Tela view="aula" f={f} courses={courses} className="w-[92%] ring-1 ring-black/10" />
              <Tela view="aula" f={f} courses={courses} m className="absolute bottom-0 right-0 w-[27%] ring-4 ring-white" />
            </div>
          ) : (
            <div className="relative aspect-[3/2] overflow-hidden rounded-[28px]"><Image src="/escola/comeco.jpg" alt="Pessoa estudando no computador com fones de ouvido" fill sizes="(min-width: 1024px) 660px, 100vw" className="object-cover" /></div>
          )}
        </div>
      </section>

      {/* 7. para quem é */}
      <section className="pb-16 md:pb-28">
        <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20`}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] lg:aspect-auto lg:min-h-[640px]">
            <Image src="/escola/dono.jpg" alt="Empreendedor sorrindo no balcão do próprio negócio" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
          </div>
          <div className="lg:py-4">
            <h2 className={h2}>Para quem é a Escola</h2>
            <dl className="mt-8 space-y-8 md:mt-11">
              {PEOPLE.map(([t, x]) => <div key={t}><dt className="text-[21px] font-medium">{t}</dt><dd className="mt-1.5 max-w-[60ch] text-[16.5px] leading-relaxed text-[#444746]">{x}</dd></div>)}
            </dl>
          </div>
        </div>
      </section>

      {/* 8. planos */}
      <section id="planos" className="scroll-mt-[108px] bg-[#F0F4F9] py-14 md:py-24">
        <div className={`${wrap} !max-w-[1120px]`}>
          <div className="mb-9 grid gap-4 md:mb-12 md:grid-cols-2 md:items-end md:gap-16">
            <h2 className={h2}>Escolha como quer estudar</h2>
            <p className={lead}>Os dois planos dão acesso aos mesmos cursos. O que muda é a forma de pagar e o tempo de acesso.</p>
          </div>
          <Prices />
        </div>
      </section>

      {/* 9. dúvidas */}
      <section className="py-16 md:py-28">
        <div className={`${wrap} grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-20`}>
          <h2 className={`${h2} lg:sticky lg:top-[170px] lg:self-start`}>Perguntas frequentes</h2>
          <div>
            {FAQ.map((x, i) => (
              <details key={x.q} open={i === 0} className="group border-b border-[#D5DCE5]">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[18px] font-medium leading-snug"><h3 className="!text-[18px] font-medium">{x.q}</h3><ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
                <p className="max-w-[66ch] pb-6 text-[16.5px] leading-relaxed text-[#444746]">{x.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 10. fechamento */}
      <section className="grid bg-[#1F1F1F] text-white lg:grid-cols-2">
        <div className="relative min-h-[280px] lg:order-last lg:min-h-[560px]">
          <Image src="/escola/grupo.jpg" alt="Grupo conversando em volta de uma mesa de trabalho" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex items-center px-5 py-14 md:px-8 lg:py-20 lg:pl-[max(32px,calc(50vw-588px))] lg:pr-16">
          <div>
            <h2 className={h2}>O próximo passo no seu desenvolvimento profissional começa com conhecimento</h2>
            <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-white/80 md:text-[19px]">Explore novos assuntos, desenvolva habilidades e encontre conteúdos que fazem sentido para o seu trabalho e seus objetivos.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={signup("/aluno/teste")} className={`${btn} bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]`}>{START}</Link>
              <Link href="/aluno/entrar" className={`${btn} border border-white/60 hover:border-white`}>Já sou aluno</Link>
            </div>
          </div>
        </div>
      </section>

      {/* celular: atalho sempre à mão, até o rodapé */}
      <div className="sticky bottom-0 z-30 flex gap-2.5 border-t border-[#E1E3E1] bg-white p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <a href="#planos" className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#0B57D0] text-[16px] font-medium text-white">{START}</a>
        <Link href="/aluno/entrar" className="flex h-12 items-center justify-center rounded-full bg-[#F0F4F9] px-6 text-[16px] font-medium">Entrar</Link>
      </div>
    </main>
  );
}
