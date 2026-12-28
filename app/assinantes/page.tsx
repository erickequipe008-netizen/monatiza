import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { BookOpen, Check, ChevronDown, Mail, Minus, Newspaper } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { BRAND_ICONS } from "@/components/icons/brandIcons";
import PlanPicker from "@/components/premium/PlanPicker";
import { plusFont } from "@/components/premium/plusFont";
import { listPublishedMagazines } from "@/lib/magazines";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 600;

export const metadata = {
  title: "MonatizaPlus: assinatura do portal",
  description: "Assine o MonatizaPlus: portal completo sem anúncios, revistas digitais, newsletter por e-mail e notícias diárias no WhatsApp.",
  alternates: { canonical: `${SITE_URL}/assinantes` },
};

/** Últimas matérias publicadas: os exemplos da página são sempre notícias de verdade. */
async function latest() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const { data } = await createClient(url, key)
    .from("articles")
    .select("id, slug, title, category, image_url")
    .eq("status", "publicado")
    .not("image_url", "is", null)
    .order("created_at", { ascending: false })
    .limit(3);
  return data || [];
}

const WhatsApp = ({ className }: { className: string }) => (
  <svg viewBox={BRAND_ICONS.whatsapp.viewBox} className={className} fill="currentColor" aria-hidden><path d={BRAND_ICONS.whatsapp.path} /></svg>
);

/** false = não tem; texto = como funciona na conta grátis. */
const COMPARE: { what: string; free: boolean | string; plus: boolean | string }[] = [
  { what: "Matérias abertas do portal", free: true, plus: true },
  { what: "Comentários e comunidade no app", free: true, plus: true },
  { what: "Matérias exclusivas", free: false, plus: true },
  { what: "Leitura sem anúncios", free: false, plus: true },
  { what: "Revistas digitais em PDF", free: "Compra avulsa", plus: "Todas incluídas" },
  { what: "Newsletter no e-mail", free: false, plus: true },
  { what: "Notícias diárias no WhatsApp", free: false, plus: true },
];

const STEPS = [
  ["Escolha o plano", "Anual ou mensal. Os dois incluem tudo."],
  ["Crie sua conta e pague", "No cartão ou por Pix Automático, na página segura da Stripe."],
  ["Informe seu WhatsApp", "O número é pedido no pagamento. O acesso é liberado na confirmação."],
];

/** Cada resposta precisa bater com o que o site faz. Mudou uma regra? Revise aqui. */
const FAQ = [
  { q: "Quando o acesso é liberado?", a: "Assim que o pagamento é confirmado. No cartão e no Pix, isso costuma levar poucos instantes." },
  { q: "Como recebo as notícias no WhatsApp?", a: "Informe na tela de pagamento o telefone que você usa no WhatsApp. É para ele que as notícias são enviadas." },
  { q: "Como leio as revistas?", a: "Entre com a sua conta e abra a página Revista. Cada edição mostra o botão para ler ou baixar." },
  { q: "A assinatura renova sozinha?", a: "Sim. O mensal renova a cada mês e o anual a cada ano, pela mesma forma de pagamento, até você cancelar." },
  { q: "Como cancelo?", a: "No seu painel, pelo botão Gerenciar assinatura. O acesso continua até o fim do período pago." },
];

const h2 = "text-[24px] font-medium leading-tight tracking-[-0.02em] text-balance md:text-[28px]";
const card = "flex flex-col overflow-hidden rounded-[24px] p-6 md:p-7";
const thumb = "block !h-full !w-full !max-w-none object-cover";

function Mark({ v }: { v: boolean | string }) {
  if (typeof v === "string") return <span className="text-[13px] leading-snug">{v}</span>;
  return v ? <Check size={18} strokeWidth={2.2} className="mx-auto" aria-label="Incluído" /> : <Minus size={18} className="mx-auto text-[#747775]" aria-label="Não incluído" />;
}

export default async function AssinantesPage() {
  const [mags, news] = await Promise.all([listPublishedMagazines(), latest()]);
  const covers = mags.filter((m) => m.cover_url).slice(0, 5);
  const fan = covers.slice(0, 3);
  return (
    <>
      <Breadcrumbs items={[{ name: "Assinantes", path: "/assinantes" }]} />
      <main className={`${plusFont.className} bg-white text-[15px] leading-relaxed text-[#1f1f1f]`}>
        {/* abertura */}
        <section className="mx-auto grid max-w-[1080px] items-center gap-10 px-5 py-12 md:py-16 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div className="text-center lg:text-left">
            <p className="font-serif text-[20px] font-black leading-none tracking-tight">monatiza</p>
            <h1 className="plus-gradiente mx-auto mt-3 w-fit pb-1.5 text-[44px] font-medium leading-[1.05] tracking-[-0.035em] md:text-[60px] lg:mx-0">MonatizaPlus</h1>
            <p className="mx-auto mb-6 mt-2 max-w-[44ch] text-[16px] text-[#444746] text-pretty lg:mx-0">
              Todas as matérias sem anúncios, as revistas digitais, a newsletter no e-mail e as notícias do dia no seu WhatsApp.
            </p>
            <PlanPicker left />
            <p className="mt-4 text-[14px] text-[#444746]">
              Já é assinante? <Link href="/painel/login?next=/painel" className="font-medium text-[#0b57d0] hover:underline">Entrar</Link>
            </p>
          </div>
          {fan.length === 3 && (
            <div aria-hidden className="relative mx-auto h-[270px] w-full max-w-[420px] overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#d3e3fd,#e9ddf7_55%,#fbdfe2)] sm:h-[340px]">
              {fan.map((m, i) => (
                <span
                  key={m.id}
                  className="absolute left-1/2 top-[14%] block w-[40%] overflow-hidden rounded-lg shadow-[0_14px_34px_-14px_rgba(31,31,31,0.5)]"
                  style={{ aspectRatio: "3/4", zIndex: i === 0 ? 3 : 2, transform: ["translateX(-50%)", "translateX(-94%) translateY(8%) rotate(-8deg)", "translateX(-6%) translateY(8%) rotate(8deg)"][i] }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.cover_url!} alt="" className={thumb} />
                </span>
              ))}
            </div>
          )}
        </section>

        {/* o que vem na assinatura, com exemplos reais */}
        <section aria-labelledby="inclui" className="mx-auto max-w-[1080px] px-5 pb-14 md:pb-20">
          <h2 id="inclui" className={`${h2} mb-6 md:mb-8`}>O que vem na assinatura</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <article className={`${card} bg-[#e8f0fe]`}>
              <Newspaper size={24} strokeWidth={1.7} color="#0b57d0" aria-hidden />
              <h3 className="mt-3 text-[17px] font-medium">Portal completo</h3>
              <p className="mt-1 text-[#444746]">Negócios, IA, mercado, política e as outras editorias, com as matérias exclusivas abertas e nenhum anúncio na leitura.</p>
              {news.length > 0 && (
                <ul className="mt-5 space-y-2.5">
                  {news.map((a) => (
                    <li key={a.id}>
                      <Link href={`/noticia/${a.slug}`} className="group flex items-center gap-3 rounded-xl bg-white p-2.5">
                        <span className="block h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#d3e3fd]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={a.image_url!} alt="" loading="lazy" className={thumb} />
                        </span>
                        <span className="line-clamp-2 text-[14px] leading-snug group-hover:underline">{a.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            <article className={`${card} bg-[#f1ebfa]`}>
              <BookOpen size={24} strokeWidth={1.7} color="#7b4fb0" aria-hidden />
              <h3 className="mt-3 text-[17px] font-medium">Revistas digitais</h3>
              <p className="mt-1 text-[#444746]">
                {mags.length > 4 ? `As ${mags.length} edições publicadas` : "Todas as edições publicadas"} e as próximas, para ler ou baixar em PDF sem pagar por unidade.
              </p>
              {covers.length >= 3 && (
                <ul className="mt-auto flex gap-3 pt-6">
                  {covers.slice(0, 3).map((m) => (
                    <li key={m.id} className="min-w-0 flex-1">
                      <Link href={`/revista/${m.slug}`} className="block overflow-hidden rounded-lg bg-white" style={{ aspectRatio: "3/4" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.cover_url!} alt={m.title} loading="lazy" className={thumb} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            <article className={`${card} bg-[#fdeeef]`}>
              <Mail size={24} strokeWidth={1.7} color="#b3384a" aria-hidden />
              <h3 className="mt-3 text-[17px] font-medium">Newsletter no e-mail</h3>
              <p className="mt-1 text-[#444746]">As principais notícias reunidas numa mensagem só, com o link para ler cada uma.</p>
              {news.length > 0 && (
                <div className="mt-auto pt-5">
                  <div className="rounded-xl bg-white p-4">
                    <p className="flex items-center gap-2.5">
                      <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1f1f1f] font-serif text-[15px] font-black text-white">m</span>
                      <span className="text-[14px] font-medium leading-tight">Monatiza<span className="block text-[13px] font-normal text-[#444746]">Principais notícias</span></span>
                    </p>
                    <ul className="mt-3 space-y-2 border-t border-[#f1dfe1] pt-3 text-[14px] leading-snug">
                      {news.map((a) => <li key={a.id} className="line-clamp-1">{a.title}</li>)}
                    </ul>
                  </div>
                </div>
              )}
            </article>

            <article className={`${card} bg-[#e4f5ea]`}>
              <WhatsApp className="h-6 w-6 text-[#128c4b]" />
              <h3 className="mt-3 text-[17px] font-medium">Notícias no WhatsApp</h3>
              <p className="mt-1 text-[#444746]">O resumo do dia, todos os dias, no número que você informar.</p>
              {news.length > 0 && (
                <div className="mt-auto pt-5">
                  <div className="max-w-[340px] rounded-2xl rounded-tl-sm bg-white p-4 text-[14px] leading-snug">
                    <p className="font-medium text-[#0f7a40]">Monatiza</p>
                    <ul className="mt-1.5 list-disc space-y-1.5 pl-4">
                      {news.map((a) => <li key={a.id}>{a.title}</li>)}
                    </ul>
                  </div>
                </div>
              )}
            </article>
          </div>
        </section>

        {/* conta grátis x assinatura */}
        <section aria-labelledby="compare" className="mx-auto max-w-[820px] px-5 pb-14 md:pb-20">
          <h2 id="compare" className={`${h2} mb-5 md:mb-7`}>Conta grátis e MonatizaPlus</h2>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="text-[14px]">
                <th scope="col"><span className="sr-only">Recurso</span></th>
                <th scope="col" className="w-[24%] px-2 pb-3 text-center font-medium">Grátis</th>
                <th scope="col" className="w-[28%] rounded-t-2xl bg-[#e8f0fe] px-2 pb-3 pt-3 text-center font-medium text-[#0842a0]">MonatizaPlus</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((c, i) => (
                <tr key={c.what} className="border-t border-[#e1e3e1]">
                  <th scope="row" className="py-3 pr-3 text-[15px] font-normal leading-snug">{c.what}</th>
                  <td className="px-2 py-3 text-center text-[#444746]"><Mark v={c.free} /></td>
                  <td className={`bg-[#e8f0fe] px-2 py-3 text-center font-medium text-[#0842a0] ${i === COMPARE.length - 1 ? "rounded-b-2xl" : ""}`}><Mark v={c.plus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* como assinar */}
        <section aria-labelledby="como" className="bg-[#f0f4f9] py-12 md:py-16">
          <div className="mx-auto max-w-[1080px] px-5">
            <h2 id="como" className={`${h2} mb-6 md:mb-8`}>Como assinar</h2>
            <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
              {STEPS.map(([t, x], i) => (
                <li key={t} className="flex gap-4">
                  <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0b57d0] text-[14px] font-medium text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-[16px] font-medium leading-8">{t}</h3>
                    <p className="text-[#444746]">{x}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* dúvidas e fechamento */}
        <section aria-labelledby="duvidas" className="mx-auto grid max-w-[1080px] gap-x-14 gap-y-10 px-5 py-14 md:py-20 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <h2 id="duvidas" className={`${h2} mb-3`}>Perguntas frequentes</h2>
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0} className="group border-b border-[#e1e3e1]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-[60ch] pb-4 text-[#444746]">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="self-start rounded-[24px] bg-[linear-gradient(135deg,#d3e3fd,#e9ddf7_55%,#fbdfe2)] p-1.5 lg:sticky lg:top-[150px]">
            <div className="rounded-[20px] bg-white px-5 py-7 text-center">
              <p className="mb-5 text-[18px] font-medium">Escolha seu plano</p>
              <PlanPicker />
              <Link href="/termos" className="mt-4 inline-block text-[13px] text-[#444746] underline underline-offset-4 hover:text-[#1f1f1f]">Regulamento</Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
