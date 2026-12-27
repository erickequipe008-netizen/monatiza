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
  const btn = "inline-flex h-[52px] items-center justify-center rounded-xl px-5 text-[15px] md:px-7 md:text-[16px] font-semibold transition-colors";

  return (
    <main className="mx-auto max-w-[1320px] px-4 pb-8 pt-4 md:px-6 md:pb-12 md:pt-6">
      <section className="rounded-[28px] bg-white">
        <div className="grid gap-7 p-6 md:grid-cols-[1.35fr_1fr] md:gap-14 md:p-12">
          <div className="order-2 md:order-1 md:self-center">
            <h1 className="text-[42px] text-balance md:text-[72px]">{c.title}</h1>
            {c.description && <p className="mt-5 max-w-[56ch] text-[18px] leading-[1.5] text-[#55555D]">{c.description}</p>}
            <p className="mt-5 text-[16px] text-[#55555D]">{plural(c.lessons, "aula", "aulas")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {c.in_plan && (
                <Link href="/escola#planos" className={`${btn} bg-black text-white hover:bg-[#2B2B30]`}>
                  Planos a partir de {brl(SCHOOL_PLANS.anual.perMonth)} ao mês
                </Link>
              )}
              {c.price_cents && (
                <Link
                  href={`/aluno/assinar?curso=${c.id}`}
                  className={`${btn} ${c.in_plan ? "bg-[#F4F4F6] text-black hover:bg-[#E4E4E9]" : "bg-black text-white hover:bg-[#2B2B30]"}`}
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
        <section className="mt-4 rounded-[28px] bg-white p-6 md:mt-5 md:p-12">
          <h2 className="text-[34px] md:text-[48px]">O que você vai ver</h2>
          <div className="mt-8 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {modules.map((m) => (
              <div key={m.id}>
                <h3 className="text-[19px] font-semibold">{m.title}</h3>
                <ul className="mt-3 space-y-2 text-[16px] text-[#55555D]">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex items-baseline justify-between gap-6">
                      <span>{l.title}</span>
                      <span className="shrink-0 text-[14px] text-[#66666E]">{l.kind === "pdf" ? "PDF" : "Vídeo"}</span>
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
