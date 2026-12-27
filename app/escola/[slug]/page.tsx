import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FileText, PlayCircle } from "lucide-react";
import { CourseCard } from "@/components/escola/Catalog";
import Cover from "@/components/escola/Cover";
import { publicCourse, publicCourses } from "@/lib/schoolServer";
import { brl, plural } from "@/lib/school";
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
  const videos = modules.flatMap((m) => m.lessons).filter((l) => l.kind !== "pdf").length;
  const pdfs = modules.flatMap((m) => m.lessons).length - videos;
  const more = (await publicCourses().catch(() => [])).filter((x) => x.id !== c.id);
  const others = [...more.filter((x) => x.category === c.category), ...more.filter((x) => x.category !== c.category)].slice(0, 4);
  const btn = "inline-flex h-[52px] items-center justify-center rounded-full px-7 text-[15px] font-medium transition-colors md:px-8 md:text-[16px]";
  const h2 = "text-[32px] text-balance md:text-[46px]";
  const wrap = "mx-auto max-w-[1200px] px-5 md:px-8";

  return (
    <main className="bg-white">
      <section className="relative isolate flex min-h-[520px] items-end overflow-hidden text-white md:min-h-[620px]">
        <Cover c={c} sizes="100vw" className="!absolute inset-0 -z-10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
        <div className={`${wrap} w-full pb-12 pt-32 md:pb-20`}>
          <h1 className="max-w-[16ch] text-[44px] text-balance md:text-[80px]">{c.title}</h1>
          {c.description && <p className="mt-5 max-w-[54ch] text-[17px] leading-[1.55] text-white/90 md:text-[20px]">{c.description}</p>}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href={modules.length ? "#conteudo" : "#comecar"} className={`${btn} bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]`}>{modules.length ? "Ver o conteúdo" : "Quero este curso"}</a>
            <Link href={`/aluno/curso/${c.id}`} className="text-[16px] font-medium underline underline-offset-4">Já tenho acesso</Link>
          </div>
        </div>
      </section>

      {modules.length > 0 && (
        <section id="conteudo" className={`${wrap} scroll-mt-[130px] grid gap-9 py-14 md:grid-cols-[1fr_1.6fr] md:gap-20 md:py-24`}>
          <div>
            <h2 className={h2}>Conteúdo do curso</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#444746]">
              {plural(modules.length, "módulo", "módulos")} com {[videos && plural(videos, "vídeo", "vídeos"), pdfs && plural(pdfs, "material em PDF", "materiais em PDF")].filter(Boolean).join(" e ")}.
            </p>
          </div>
          <div className="space-y-3">
            {modules.map((m, i) => (
              <details key={m.id} open={i === 0} className="group rounded-[24px] bg-[#F0F4F9] px-5 md:px-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="text-[18px] font-semibold">{m.title}</span>
                  <span className="shrink-0 text-[14px] text-[#5F6368]">{plural(m.lessons.length, "aula", "aulas")}</span>
                </summary>
                <ul className="space-y-3 pb-6 text-[16px]">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex items-center gap-3">
                      {l.kind === "pdf" ? <FileText size={17} className="shrink-0" /> : <PlayCircle size={17} className="shrink-0" />}
                      <span className="flex-1">{l.title}</span>
                      <span className="text-[14px] text-[#5F6368]">{l.kind === "pdf" ? "PDF" : "Vídeo"}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}

      <section id="comecar" className="scroll-mt-[130px] bg-[#F0F4F9]">
        <div className={`${wrap} text-center`}>
          <div className="py-16 md:py-28">
            <h2 className={h2}>Assista no seu ritmo</h2>
            <p className="mx-auto mt-4 max-w-[54ch] text-[17px] leading-relaxed text-[#444746]">
              As aulas ficam no seu painel, no celular e no computador, e o progresso é salvo na sua conta.{" "}
              {c.in_plan ? "Este curso faz parte dos planos da Escola, com os outros cursos incluídos." : "Este curso é vendido à parte: você paga uma vez e ele fica na sua conta."}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {c.in_plan && <Link href="/escola#planos" className={`${btn} bg-[#1F1F1F] text-white hover:bg-[#444746]`}>Conhecer os planos</Link>}
              {c.price_cents && (
                <Link href={`/aluno/assinar?curso=${c.id}`} className={`${btn} ${c.in_plan ? "bg-white hover:bg-[#E1E8F0]" : "bg-[#1F1F1F] text-white hover:bg-[#444746]"}`}>
                  Comprar {c.in_plan ? "só este" : ""} por {brl(c.price_cents)}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {others.length > 0 && (
        <section className={`${wrap} py-14 md:py-24`}>
          <h2 className={h2}>Outros cursos</h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {others.map((o) => (
              <li key={o.id}>
                <CourseCard c={o} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
