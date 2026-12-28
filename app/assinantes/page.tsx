import Link from "next/link";
import { BookOpen, ChevronDown, Mail, Newspaper } from "lucide-react";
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

const icon = "h-7 w-7";
const BENEFITS = [
  { icon: <Newspaper className={icon} strokeWidth={1.6} color="#4285f4" aria-hidden />, title: "Portal completo", text: "Todas as matérias abertas, inclusive as exclusivas, e nenhum anúncio na leitura." },
  { icon: <BookOpen className={icon} strokeWidth={1.6} color="#9b72cb" aria-hidden />, title: "Revistas digitais", text: "Leia ou baixe em PDF todas as edições publicadas, sem pagar por unidade." },
  { icon: <Mail className={icon} strokeWidth={1.6} color="#d96570" aria-hidden />, title: "Newsletter no e-mail", text: "As principais notícias reunidas na sua caixa de entrada." },
  {
    icon: <svg viewBox={BRAND_ICONS.whatsapp.viewBox} className={icon} fill="#25D366" aria-hidden><path d={BRAND_ICONS.whatsapp.path} /></svg>,
    title: "Notícias no WhatsApp",
    text: "O resumo do dia enviado todos os dias para o seu número.",
  },
];

/** Cada resposta precisa bater com o que o site faz. Mudou uma regra? Revise aqui. */
const FAQ = [
  { q: "Como recebo as notícias no WhatsApp?", a: "Informe na tela de pagamento o telefone que você usa no WhatsApp. É para ele que as notícias são enviadas." },
  { q: "Como leio as revistas?", a: "Entre com a sua conta e abra a página Revista. Cada edição mostra o botão para ler ou baixar." },
  { q: "Como cancelo?", a: "No seu painel, pelo botão Gerenciar assinatura. O acesso continua até o fim do período pago." },
  { q: "A Escola de Negócios está incluída?", a: "Não. Os cursos têm planos próprios, na página da Escola." },
];

export default async function AssinantesPage() {
  const covers = (await listPublishedMagazines()).filter((m) => m.cover_url).slice(0, 5);
  return (
    <>
      <Breadcrumbs items={[{ name: "Assinantes", path: "/assinantes" }]} />
      <main className={`${plusFont.className} bg-white text-[#1f1f1f]`}>
        {/* abertura e planos */}
        <section className="mx-auto max-w-[760px] px-5 pb-16 pt-14 text-center md:pb-24 md:pt-24">
          <p className="font-serif text-[24px] font-black leading-none tracking-tight">monatiza</p>
          <h1 className="plus-gradiente mx-auto mt-5 w-fit pb-2 text-[52px] font-medium leading-[1.05] tracking-[-0.035em] md:text-[88px]">MonatizaPlus</h1>
          <p className="mx-auto mb-9 mt-3 max-w-[42ch] text-[17px] leading-relaxed text-balance text-[#444746] md:text-[20px]">
            Uma assinatura para o portal completo, as revistas e as notícias do dia no seu e-mail e no WhatsApp.
          </p>
          <PlanPicker />
          <p className="mt-5 text-[14px] text-[#444746]">
            Já é assinante? <Link href="/painel/login?next=/painel" className="font-medium text-[#0b57d0] hover:underline">Entrar</Link>
          </p>
        </section>

        {/* o que vem na assinatura */}
        <section aria-labelledby="inclui" className="bg-[#f0f4f9] py-16 md:py-24">
          <div className="mx-auto max-w-[1080px] px-5">
            <h2 id="inclui" className="text-center text-[30px] font-medium leading-tight tracking-[-0.025em] text-balance md:text-[42px]">O que vem na assinatura</h2>
            <ul className="mt-10 grid gap-x-8 gap-y-9 sm:grid-cols-2 md:mt-14 lg:grid-cols-4">
              {BENEFITS.map((b) => (
                <li key={b.title}>
                  {b.icon}
                  <h3 className="mt-4 text-[19px] font-medium">{b.title}</h3>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-[#444746]">{b.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* capas reais das edições incluídas */}
        {covers.length >= 3 && (
          <section aria-labelledby="revistas" className="py-16 md:py-24">
            <div className="mx-auto max-w-[1080px] px-5">
              <h2 id="revistas" className="text-center text-[30px] font-medium leading-tight tracking-[-0.025em] md:text-[42px]">Revistas incluídas</h2>
              <ul className="mt-9 flex snap-x gap-4 overflow-x-auto [scrollbar-width:none] md:mt-12 md:justify-center md:gap-6 [&::-webkit-scrollbar]:hidden">
                {covers.map((m) => (
                  <li key={m.id} className="w-[150px] shrink-0 snap-start md:w-[180px]">
                    <Link href={`/revista/${m.slug}`} className="block overflow-hidden rounded-xl bg-[#f0f4f9]" style={{ aspectRatio: "3/4" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.cover_url!} alt={m.title} loading="lazy" className="block !h-full !w-full !max-w-none object-cover" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* dúvidas */}
        <section aria-labelledby="duvidas" className={`mx-auto max-w-[720px] px-5 pb-20 md:pb-28 ${covers.length >= 3 ? "" : "pt-16 md:pt-24"}`}>
          <h2 id="duvidas" className="mb-6 text-center text-[30px] font-medium leading-tight tracking-[-0.025em] md:mb-9 md:text-[42px]">Perguntas frequentes</h2>
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-[#e1e3e1]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown size={20} strokeWidth={1.75} aria-hidden className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[60ch] pb-5 text-[16px] leading-relaxed text-[#444746]">{f.a}</p>
            </details>
          ))}
          <p className="mt-8 text-center text-[13px]"><Link href="/termos" className="text-[#444746] underline underline-offset-4 hover:text-[#1f1f1f]">Regulamento</Link></p>
        </section>
      </main>
    </>
  );
}
