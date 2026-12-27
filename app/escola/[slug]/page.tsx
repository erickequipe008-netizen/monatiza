import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import Cover from "@/components/escola/Cover";
import { publicCourse } from "@/lib/schoolServer";
import { brl, plural, SCHOOL_PLANS } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 300;

const load = cache(publicCourse);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = await load(slug);
  if (!d) return { title: "Curso não encontrado" };
  const description = d.course.description || `${d.course.title}: curso da Escola de Negócios da Monatiza.`;
  return {
    title: d.course.title,
    description,
    alternates: { canonical: `${SITE_URL}/escola/${slug}` },
    openGraph: { title: d.course.title, description, ...(d.course.cover_url ? { images: [d.course.cover_url] } : {}) },
  };
}

export default async function CursoPage({ params }: Props) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { course: c, modules } = d;
  const btn = "inline-flex h-[52px] items-center justify-center rounded-md px-7 text-[16px] font-semibold transition-colors";

  return (
    <main>
      <section className="bg-[#143D33] text-white">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-10 md:grid-cols-[1.4fr_1fr] md:gap-16 md:px-8 md:py-20">
          <div className="order-2 md:order-1 md:self-center">
            <h1 className="text-[36px] font-bold leading-[1.02] tracking-[-0.03em] text-balance md:text-[56px]">{c.title}</h1>
            {c.description && <p className="mt-5 max-w-[56ch] text-[18px] leading-[1.5] text-white/85">{c.description}</p>}
            <p className="mt-5 text-[16px] text-white/85">{plural(c.lessons, "aula", "aulas")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {c.in_plan && (
                <Link href="/escola#planos" className={`${btn} bg-[#FFD84A] text-[#14211D] hover:bg-white`}>
                  Assinar a partir de {brl(SCHOOL_PLANS.anual.perMonth)} por mês
                </Link>
              )}
              {c.price_cents && (
                <Link
                  href={`/aluno/assinar?curso=${c.id}`}
                  className={`${btn} ${c.in_plan ? "bg-white/10 text-white hover:bg-white/20" : "bg-[#FFD84A] text-[#14211D] hover:bg-white"}`}
                >
                  Comprar por {brl(c.price_cents)}
                </Link>
              )}
            </div>
            <Link href={`/aluno/curso/${c.id}`} className="mt-6 inline-block text-[15px] font-medium underline underline-offset-4">
              Já tenho acesso
            </Link>
          </div>
          <Cover c={c} className="order-1 max-w-[260px] md:order-2 md:max-w-none" />
        </div>
      </section>

      {modules.length > 0 && (
        <section className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
          <h2 className="text-[28px] font-bold tracking-[-0.025em] md:text-[36px]">O que você vai ver</h2>
          <div className="mt-8 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {modules.map((m) => (
              <div key={m.id}>
                <h3 className="text-[19px] font-semibold">{m.title}</h3>
                <ul className="mt-3 space-y-2 text-[16px] text-[#46534E]">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex items-baseline justify-between gap-6">
                      <span>{l.title}</span>
                      <span className="shrink-0 text-[14px] text-[#5E6B66]">{l.kind === "pdf" ? "PDF" : "Vídeo"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
