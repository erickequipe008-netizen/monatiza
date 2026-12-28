import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, FileText, Play } from "lucide-react";
import Audience from "@/components/escola/Audience";
import Prices, { TRIAL_HREF } from "@/components/escola/Prices";
import { schoolCategories } from "@/lib/schoolServer";
import { brl, SCHOOL_PLANS, themePhoto, TRIAL_DAYS } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/support";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Escola de Negócios",
  description: "Cursos de negócios, inteligência artificial, tecnologia e saúde da Monatiza, para usar no trabalho e na sua empresa.",
  alternates: { canonical: `${SITE_URL}/escola` },
};

const FAQ = [
  {
    q: "Como funciona o teste grátis?",
    a: `Você cria a conta, escolhe um curso e assiste a ele por ${TRIAL_DAYS} dias. Não pedimos cartão. No fim do prazo o curso fecha e nada é cobrado. Vale uma vez por conta, e os outros cursos abrem com um plano ou com a compra avulsa.`,
  },
  {
    q: "Preciso ter experiência ou empresa aberta?",
    a: "Não. Cada curso explica do que trata, para você escolher por onde começar.",
  },
  {
    q: "Como assisto às aulas?",
    a: "Pelo navegador, no celular ou no computador. Você entra com e-mail e senha e continua de onde parou em qualquer aparelho.",
  },
  {
    q: "Qual a diferença entre o mensal e o anual?",
    a: `As aulas são as mesmas. O mensal cobra ${brl(SCHOOL_PLANS.mensal.charge)} no cartão todo mês. O anual é um pagamento de ${brl(SCHOOL_PLANS.anual.charge)}, no cartão ou no Pix, vale 12 meses e não renova sozinho.`,
  },
  {
    q: "Posso comprar só um curso?",
    a: "Alguns cursos também são vendidos separados, com pagamento único. O preço aparece na página do curso, dentro do painel.",
  },
  {
    q: "Como cancelo o plano mensal?",
    a: "No painel, em Minha conta. Você continua com acesso até o fim do período que já pagou e não é cobrado de novo.",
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

const STEPS = [
  ["Crie sua conta", "Com e-mail ou com o Google. É grátis e leva menos de um minuto."],
  ["Escolha um curso", "Veja a apresentação de cada um no painel e abra o que mais combina com você."],
  [`Assista por ${TRIAL_DAYS} dias`, "Todas as aulas do curso escolhido, sem cartão. Gostou? Assine e continue de onde parou."],
];

/** O que existe dentro dos cursos (nada aqui é promessa: são recursos do painel). */
const INSIDE = [
  { photo: "negocios-3", title: "Aulas em módulos", text: "Do básico ao avançado, na ordem certa, com seu progresso marcado em cada aula." },
  { photo: "tecnologia-2", title: "Materiais para baixar", text: "Conteúdo de apoio para consultar depois e usar na rotina." },
  { photo: "ia-3", title: "Avaliações", text: "Perguntas ao longo do curso para conferir o que você aprendeu." },
  { photo: "empresa", title: "Certificado", text: "Nos cursos com certificado, você emite o seu no painel, com código de validação." },
];

const cta = "inline-flex h-14 items-center justify-center gap-2.5 rounded-full px-8 text-[17px] font-medium transition-colors";
const blue = `${cta} bg-[#0B57D0] text-white hover:bg-[#0842A0]`;
const white = `${cta} bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]`;
const Trial = ({ className = blue }: { className?: string }) => (
  <Link href={TRIAL_HREF} className={className}>Testar grátis por {TRIAL_DAYS} dias <ArrowRight size={19} /></Link>
);

const h2 = "text-[38px] text-balance md:text-[60px]";
const wrap = "mx-auto max-w-[1240px] px-5 md:px-8";
const lead = "text-[17px] leading-relaxed text-[#444746] md:text-[20px]";

export default async function EscolaPage() {
  const themes = await schoolCategories();
  return (
    <main className="bg-white">
      {/* abertura: foto em tela cheia */}
      <section className="relative isolate bg-[#173A4A] h-[calc(100svh-108px)] min-h-[640px] overflow-hidden text-white md:h-[calc(100vh-128px)] md:max-h-[920px]">
        <div className="absolute inset-0 -z-10 md:left-[34%] md:[mask-image:linear-gradient(to_right,transparent,#000_42%)]">
          <Image src="/escola/abertura.jpg" alt="Mulher de perfil, de olhos fechados, com a cidade ao entardecer ao fundo" fill priority sizes="(min-width: 768px) 66vw, 100vw" className="object-cover object-[62%_30%] max-md:!top-[24%] max-md:!h-[76%] max-md:[mask-image:linear-gradient(to_bottom,transparent,#000_38%)] md:object-[50%_33%]" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-black/25 to-transparent md:hidden" />
        <div className={`${wrap} flex h-full flex-col pb-7 pt-10 md:justify-center md:pb-16 md:pt-0`}>
          <h1 className="max-w-[12ch] text-[48px] !leading-[0.98] md:text-[84px]">Leia, aprenda e evolua</h1>
          <p className="mt-5 max-w-[36ch] text-[17px] leading-[1.45] md:mt-7 md:text-[21px]">Acesse a Escola de Negócios da Monatiza, para usar no trabalho e na sua empresa.</p>
          <div className="mt-7 flex flex-wrap items-center gap-3 md:mt-9">
            <Trial className={white} />
            <a href="#planos" className={`${cta} border border-white/70 hover:border-white hover:bg-white/10`}>Ver planos</a>
          </div>
          <p className="mt-5 hidden text-[16px] md:block">Já é aluno? <Link href="/aluno/entrar" className="font-medium underline underline-offset-4">Entrar no painel</Link></p>
          {/* cartão da aula sobre a foto */}
          <div aria-hidden className="mt-auto hidden w-full max-w-[380px] md:flex items-center gap-4 self-center rounded-[22px] bg-white p-4 text-[#1F1F1F] md:absolute md:bottom-12 md:right-[max(32px,calc(50vw-588px))] md:mt-0">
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
            <li key={t.name} className="aspect-[3/4.6] w-[74vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none">
              <Link href="/aluno/explorar" className="group relative block h-full overflow-hidden rounded-[28px]">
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
                  <p className="mt-3 flex items-center justify-between text-[15px] font-medium text-[#0B57D0]">Ver cursos <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></p>
                </div>
              )}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap justify-center gap-3 px-5 md:mt-14">
          <Trial />
          <Link href="/aluno/explorar" className={`${cta} bg-[#F0F4F9] hover:bg-[#E1E8F0]`}>Conhecer os cursos</Link>
        </div>
      </section>

      {/* como começar */}
      <section className="bg-[#F0F4F9] py-20 md:py-32">
        <div className={`${wrap} grid items-center gap-10 md:grid-cols-2 md:gap-20`}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[32px] md:aspect-[4/4.6]">
            <Image src="/escola/estudo.jpg" alt="Pessoas estudando juntas em volta de uma mesa" fill sizes="(min-width: 768px) 580px, 100vw" className="object-cover" />
          </div>
          <div>
            <h2 className={h2}>Comece hoje, sem pagar nada</h2>
            <ol className="mb-10 mt-9 space-y-7">
              {STEPS.map(([t, x], i) => (
                <li key={t} className="flex gap-5">
                  <span className="esc-display w-7 shrink-0 text-[30px] !leading-[1.1] text-[#0B57D0]">{i + 1}</span>
                  <span><b className="block text-[20px] font-medium">{t}</b><span className="mt-1 block max-w-[44ch] text-[16px] leading-relaxed text-[#444746]">{x}</span></span>
                </li>
              ))}
            </ol>
            <Trial />
          </div>
        </div>
      </section>

      {/* o que tem dentro */}
      <section className="py-20 md:py-32">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>O que você encontra nos cursos</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-14">
            {INSIDE.map((x) => (
              <li key={x.title} className="relative isolate flex min-h-[300px] items-end overflow-hidden rounded-[28px] text-white md:min-h-[380px]">
                <Image src={`/escola/${x.photo}.jpg`} alt="" fill sizes="(min-width: 640px) 610px, 100vw" className="-z-10 object-cover" />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/50 to-black/5" />
                <span className="p-7 md:p-9"><h3 className="esc-display text-[28px] md:text-[34px]">{x.title}</h3><p className="mt-2 max-w-[40ch] text-[16px] leading-relaxed text-white/90">{x.text}</p></span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex justify-center md:mt-14"><Trial /></div>
        </div>
      </section>

      {/* a escola no celular */}
      <section className="relative isolate overflow-hidden bg-black pt-20 text-center text-white md:pt-32">
        <div className={wrap}>
          <h2 className={h2}>A aula vai com você</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-[17px] leading-relaxed text-white/75 md:text-[20px]">Comece no computador e termine no celular. Seu progresso fica salvo na conta.</p>
          <Trial className={`${white} mt-8`} />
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

      <section className="bg-white py-20 md:py-32">
        <div className={wrap}>
          <Audience />
          <div className="mt-10 flex flex-wrap justify-center gap-3 md:mt-16"><Trial /><a href="#planos" className={`${cta} bg-[#F0F4F9] hover:bg-[#E1E8F0]`}>Ver planos</a></div>
        </div>
      </section>

      {/* planos */}
      <section id="planos" className="relative isolate scroll-mt-[108px] overflow-hidden bg-black py-20 text-white md:py-32">
        <div className="esc-luz absolute inset-x-0 top-1/4 -z-10 mx-auto h-[60%] max-w-[1200px] opacity-45 blur-[100px]" />
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>Um plano, a escola inteira</h2>
          <p className="mx-auto mb-10 mt-4 max-w-[46ch] text-center text-[17px] leading-relaxed text-white/75 md:mb-16 md:text-[20px]">Teste antes, sem cartão. Depois escolha como prefere pagar.</p>
          <Prices />
          <p className="mt-10 text-center text-[16px] text-white/75">Quer só um curso? <Link href="/aluno/explorar" className="font-medium text-white underline underline-offset-4">Veja os cursos avulsos no painel</Link></p>
        </div>
      </section>

      <section className="py-20 md:py-32">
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

      {/* fechamento */}
      <section className="relative isolate flex min-h-[520px] items-center overflow-hidden bg-[#1F1F1F] text-center text-white md:min-h-[620px]">
        <Image src="/escola/grupo.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover object-[50%_35%]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-black/60" />
        <div className={wrap}>
          <h2 className={h2}>Sua próxima aula começa agora</h2>
          <p className="mx-auto mt-4 max-w-[44ch] text-[17px] leading-relaxed text-white/90 md:text-[20px]">Escolha um curso e assista por {TRIAL_DAYS} dias, sem cartão.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Trial className={white} />
            <Link href="/aluno/entrar" className={`${cta} border border-white/70 hover:border-white hover:bg-white/10`}>Já sou aluno</Link>
          </div>
        </div>
      </section>

      {/* celular: botão sempre à mão, até o rodapé */}
      <div className="sticky bottom-0 z-30 flex gap-2.5 border-t border-[#E1E3E1] bg-white p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <Link href={TRIAL_HREF} className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#0B57D0] text-[16px] font-medium text-white">Testar grátis</Link>
        <Link href="/aluno/entrar" className="flex h-12 items-center justify-center rounded-full bg-[#F0F4F9] px-6 text-[16px] font-medium">Entrar</Link>
      </div>
    </main>
  );
}
