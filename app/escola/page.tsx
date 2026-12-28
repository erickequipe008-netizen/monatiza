import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import Audience from "@/components/escola/Audience";
import Prices from "@/components/escola/Prices";
import { schoolCategories } from "@/lib/schoolServer";
import { brl, SCHOOL_PLANS, themePhoto, TRIAL_DAYS } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/support";

export const revalidate = 300;

const TITLE = "Escola de Negócios: cursos online de negócios, IA e tecnologia";
const DESCRIPTION = "Cursos online de negócios, inteligência artificial, tecnologia e saúde, para o seu desenvolvimento profissional. Comece com 7 dias grátis.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/escola` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/escola`, type: "website", locale: "pt_BR", siteName: "Monatiza", images: [{ url: `${SITE_URL}/escola/compartilhar.jpg`, width: 1200, height: 630, alt: "Pessoas estudando juntas em volta de uma mesa" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${SITE_URL}/escola/compartilhar.jpg`] },
};

const { mensal, anual } = SCHOOL_PLANS;

/** Cada resposta segue o que o código faz hoje. Mudou uma regra? Revise aqui. */
const FAQ = [
  { q: "Como funciona o período gratuito?", a: `Você assina o plano mensal com um cartão e estuda por ${TRIAL_DAYS} dias sem pagar. Depois, são ${brl(mensal.charge)} por mês. Se cancelar antes, nada é cobrado.` },
  { q: "Qual é a diferença entre os planos?", a: `Os cursos são os mesmos. O mensal é cobrado todo mês no cartão. O anual é um pagamento único de ${brl(anual.charge)}, no cartão ou Pix, e vale 12 meses.` },
  { q: "Como cancelo o plano mensal?", a: "No painel, em Minha conta. O acesso continua até o fim do período já pago." },
  { q: "O plano anual renova sozinho?", a: "Não. Ao fim dos 12 meses, você decide se quer continuar." },
  { q: "Posso comprar apenas um curso?", a: "Alguns cursos também são vendidos separadamente. O preço aparece na página do curso, dentro do painel." },
  { q: "Como acesso as aulas?", a: "Pelo navegador, no computador ou no celular. Se você já tem conta na Monatiza, use o mesmo e-mail e senha." },
  { q: "Os cursos têm certificado?", a: "Alguns têm, e isso aparece na página do curso. Você emite o certificado no painel depois de concluir as aulas e avaliações obrigatórias." },
  { q: "E se eu me arrepender da compra?", a: `Você tem 7 dias após o pagamento para pedir o valor de volta. Basta escrever para ${SUPPORT_EMAIL}.` },
];

/** Chamada e descrição de cada tema. A descrição cadastrada no admin, se houver, tem preferência. */
const TOPICS: Record<string, [string, string]> = {
  "Negócios": ["Negócios que evoluem.", "Vendas, gestão, marketing e finanças para quem faz acontecer."],
  "Inteligência Artificial": ["A inteligência do futuro, na prática.", "Ferramentas, produtividade e automação para trabalhar melhor."],
  "Tecnologia": ["O mundo está mudando. Aprenda a acompanhar.", "Tecnologia, ferramentas digitais e novas tendências."],
  "Saúde": ["Conhecimento para viver melhor.", "Bem-estar, hábitos e conhecimento sobre o setor de saúde."],
};

/** O que existe dentro dos cursos (nada aqui é promessa: são recursos do painel). */
const INSIDE = [
  { photo: "negocios-3", title: "Aulas organizadas", text: "Conteúdos divididos em módulos para aprender no seu ritmo." },
  { photo: "tecnologia-2", title: "Materiais complementares", text: "Recursos de apoio para levar o aprendizado além das aulas." },
  { photo: "ia-3", title: "Avaliações", text: "Acompanhe o que aprendeu ao longo dos cursos." },
  { photo: "empresa", title: "Certificados", text: "Comprove sua participação nos cursos que oferecem certificação." },
];

const cta = "inline-flex h-14 items-center justify-center gap-2.5 rounded-full px-8 text-[17px] font-medium transition-colors";
const blue = `${cta} bg-[#0B57D0] text-white hover:bg-[#0842A0]`;
const white = `${cta} bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]`;
/** Leva à escolha do plano; o cadastro vem depois. */
const Start = ({ className = blue }: { className?: string }) => (
  <a href="#planos" className={className}>Começar gratuitamente <ArrowRight size={19} /></a>
);

const h2 = "text-[38px] text-balance md:text-[60px]";
const wrap = "mx-auto max-w-[1240px] px-5 md:px-8";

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
          <h1 className="text-[48px] !leading-[0.98] md:text-[84px]">Aprenda mais.<br />Vá mais longe.</h1>
          <p className="mt-5 max-w-[40ch] text-[17px] leading-[1.45] text-balance md:mt-7 md:text-[21px]">Conhecimento em negócios, inteligência artificial, tecnologia e desenvolvimento profissional, em um só lugar.</p>
          <div className="mt-7 flex flex-wrap items-center gap-3 md:mt-9">
            <a href="#temas" className={`${white} max-sm:flex-1 max-sm:whitespace-nowrap max-sm:!px-4`}>Conhecer a Escola</a>
            <Link href="/aluno/entrar" className={`${cta} max-sm:flex-1 max-sm:whitespace-nowrap max-sm:!px-4 border border-white/70 hover:border-white hover:bg-white/10`}>Já sou aluno</Link>
          </div>
        </div>
      </section>

      {/* temas */}
      <section id="temas" className="scroll-mt-[110px] py-16 md:py-28">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>Escolha por onde começar.</h2>
        </div>
        <ul className="mx-auto mt-10 flex max-w-[1240px] snap-x snap-mandatory gap-4 overflow-x-auto px-5 [scrollbar-width:none] md:mt-14 md:grid md:grid-cols-4 md:gap-5 md:px-8 [&::-webkit-scrollbar]:hidden">
          {themes.map((t) => (
            <li key={t.name} className="aspect-[3/5.1] w-[74vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none">
              <a href="#planos" className="group relative block h-full overflow-hidden rounded-[28px]">
              {t.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <Image src={themePhoto(t.name)} alt="" fill sizes="(min-width: 768px) 300px, 74vw" className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/5 to-black/20" />
              <h3 className="esc-display absolute inset-x-0 top-0 p-6 text-[30px] text-white">{t.name}</h3>
              {(t.description || TOPICS[t.name]) && (
                <div className="absolute inset-x-3 bottom-3 flex min-h-[160px] flex-col rounded-[18px] bg-white p-4">
                  {TOPICS[t.name] && <p className="text-[17px] font-medium leading-snug text-balance">{TOPICS[t.name][0]}</p>}
                  <p className="mt-1.5 line-clamp-4 text-[14px] leading-snug text-[#5F6368]">{t.description || TOPICS[t.name][1]}</p>
                  <p className="mt-auto flex items-center justify-between pt-3 text-[15px] font-medium text-[#0B57D0]">Ver planos <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></p>
                </div>
              )}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap justify-center gap-3 px-5 md:mt-14">
          <Start />
        </div>
      </section>

      {/* o que tem dentro */}
      <section className="py-16 md:py-28">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>O que você encontra nos cursos.</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-14">
            {INSIDE.map((x) => (
              <li key={x.title} className="relative isolate flex min-h-[300px] items-end overflow-hidden rounded-[28px] text-white md:min-h-[380px]">
                <Image src={`/escola/${x.photo}.jpg`} alt="" fill sizes="(min-width: 640px) 610px, 100vw" className="-z-10 object-cover" />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/50 to-black/5" />
                <span className="p-7 md:p-9"><h3 className="esc-display text-[28px] md:text-[34px]">{x.title}</h3><p className="mt-2 max-w-[40ch] text-[16px] leading-relaxed text-balance text-white/90">{x.text}</p></span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex justify-center md:mt-14"><Start /></div>
        </div>
      </section>

      {/* computador e celular */}
      <section className="relative isolate overflow-hidden bg-black pt-16 text-center text-white md:pt-28">
        <div className={wrap}>
          <h2 className={h2}>Seu aprendizado acompanha você.</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-[17px] leading-relaxed text-balance text-white/75 md:text-[20px]">Estude de onde estiver. Seu progresso fica salvo na sua conta para continuar quando quiser.</p>
          <Start className={`${white} mt-8`} />
        </div>
        <div className="esc-luz absolute inset-x-0 bottom-0 -z-10 mx-auto h-[70%] max-w-[1100px] opacity-55 blur-[90px]" />
        <div aria-hidden className="esc-celular mx-auto mt-10 w-[82%] max-w-[400px] md:mt-14">
          <div className="-mb-24 rounded-[54px] border-[3px] border-white/25 bg-[#0E0E0F] p-3 text-left">
            <div className="overflow-hidden rounded-[42px] bg-white px-5 pb-28 pt-7 text-[#0F0F0F]">
              <p className="font-serif text-[24px] font-black leading-none tracking-tight">monatiza</p>
              <p className="mt-1 text-[12px] font-medium text-[#5B6065]">Escola de Negócios</p>
              <p className="mb-4 mt-6 text-[21px] font-semibold tracking-tight">Explorar cursos</p>
              <div className="grid grid-cols-2 gap-3">
                {themes.slice(0, 4).map((t) => (
                  <div key={t.name} className="overflow-hidden rounded-xl border border-[#D5D8DB]">
                    <div className="relative aspect-square"><Image src={themePhoto(t.name, 1)} alt="" fill sizes="180px" className="object-cover" /></div>
                    <p className="flex min-h-[54px] items-center px-3 text-[14px] font-semibold leading-tight">{t.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* para quem é */}
      <section className="bg-white py-16 md:py-28">
        <div className={wrap}>
          <Audience />
          <div className="mt-10 flex flex-wrap justify-center gap-3 md:mt-16"><Start /></div>
        </div>
      </section>

      {/* planos */}
      <section id="planos" className="scroll-mt-[108px] bg-black py-14 text-white md:py-24">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>Escolha como quer aprender.</h2>
          <p className="mx-auto mb-8 mt-4 max-w-[50ch] text-center text-[17px] leading-relaxed text-balance text-white/75 md:mb-12 md:text-[20px]">Tenha acesso aos cursos da Escola e desenvolva novos conhecimentos no seu ritmo.</p>
          <Prices />
        </div>
      </section>

      <section className="py-16 md:py-28">
        <div className={`${wrap} !max-w-[860px]`}>
          <h2 className={`${h2} mb-8 text-center md:mb-12`}>Perguntas frequentes</h2>
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0} className="group border-b border-[#E1E3E1]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[66ch] pb-6 text-[16px] leading-relaxed text-[#444746]">{f.a.replace(/R\$ /g, "R$\u00a0")}</p>
            </details>
          ))}
        </div>
      </section>

      {/* fechamento */}
      <section className="relative isolate flex min-h-[520px] items-center overflow-hidden bg-[#1F1F1F] text-center text-white md:min-h-[620px]">
        <Image src="/escola/grupo.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover object-[50%_35%]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-black/60" />
        <div className={wrap}>
          <h2 className={h2}>Seu próximo passo começa aqui.</h2>
          <p className="mx-auto mt-4 max-w-[44ch] text-[17px] leading-relaxed text-white/90 md:text-[20px]">Experimente o plano mensal por {TRIAL_DAYS} dias grátis.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Start className={white} />
            <Link href="/aluno/entrar" className={`${cta} border border-white/70 hover:border-white hover:bg-white/10`}>Já sou aluno</Link>
          </div>
        </div>
      </section>

      {/* celular: botão sempre à mão, até o rodapé */}
      <div className="sticky bottom-0 z-30 flex gap-2.5 border-t border-[#E1E3E1] bg-white p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <a href="#planos" className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#0B57D0] text-[16px] font-medium text-white">Começar gratuitamente</a>
        <Link href="/aluno/entrar" className="flex h-12 items-center justify-center rounded-full bg-[#F0F4F9] px-6 text-[16px] font-medium">Entrar</Link>
      </div>
    </main>
  );
}
