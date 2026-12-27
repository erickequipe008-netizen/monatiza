import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FileText, PlayCircle } from "lucide-react";
import { StudentDrawing } from "@/components/escola/Drawings";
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
  const btn = "inline-flex h-[52px] items-center justify-center rounded-xl px-6 text-[15px] font-semibold transition-colors md:px-8 md:text-[16px]";
  const h2 = "text-[32px] text-balance md:text-[46px]";
  const wrap = "mx-auto max-w-[1200px] px-5 md:px-8";

  return (
    <main className="bg-white">
      <section className="bg-black text-white">
        <div className={`${wrap} grid gap-9 py-12 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-20 md:py-24`}>
          <div>
            {c.category && <p className="mb-3 text-[16px] text-white/75">{c.category}</p>}
            <h1 className="text-[40px] text-balance md:text-[68px]">{c.title}</h1>
            {c.description && <p className="mt-5 max-w-[56ch] text-[17px] leading-[1.6] text-white/80 md:text-[19px]">{c.description}</p>}
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <a href={modules.length ? "#conteudo" : "#comecar"} className={`${btn} bg-white text-black hover:bg-[#DCDCE2]`}>{modules.length ? "Ver o conteúdo" : "Quero este curso"}</a>
              <Link href={`/aluno/curso/${c.id}`} className="text-[16px] font-medium underline underline-offset-4">Já tenho acesso</Link>
            </div>
          </div>
          <Cover c={c} className="order-first max-w-[300px] md:order-none md:max-w-none" />
        </div>
      </section>

      {modules.length > 0 && (
        <section id="conteudo" className={`${wrap} scroll-mt-[130px] grid gap-9 py-14 md:grid-cols-[1fr_1.6fr] md:gap-20 md:py-24`}>
          <div>
            <h2 className={h2}>Conteúdo do curso</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#55555D]">
              {plural(modules.length, "módulo", "módulos")} com {[videos && plural(videos, "vídeo", "vídeos"), pdfs && plural(pdfs, "material em PDF", "materiais em PDF")].filter(Boolean).join(" e ")}.
            </p>
          </div>
          <div className="space-y-3">
            {modules.map((m, i) => (
              <details key={m.id} open={i === 0} className="group rounded-2xl bg-[#F4F4F6] px-5 md:px-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="text-[18px] font-semibold">{m.title}</span>
                  <span className="shrink-0 text-[14px] text-[#66666E]">{plural(m.lessons.length, "aula", "aulas")}</span>
                </summary>
                <ul className="space-y-3 pb-6 text-[16px]">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex items-center gap-3">
                      {l.kind === "pdf" ? <FileText size={17} className="shrink-0" /> : <PlayCircle size={17} className="shrink-0" />}
                      <span className="flex-1">{l.title}</span>
                      <span className="text-[14px] text-[#66666E]">{l.kind === "pdf" ? "PDF" : "Vídeo"}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}

      <section id="comecar" className="scroll-mt-[130px] overflow-hidden bg-[#F0F0F3]">
        <div className={`${wrap} grid items-end gap-6 md:grid-cols-[1.5fr_1fr]`}>
          <div className="pt-14 md:py-24">
            <h2 className={h2}>Assista no seu ritmo</h2>
            <p className="mt-4 max-w-[54ch] text-[17px] leading-relaxed text-[#55555D]">
              As aulas ficam no seu painel, no celular e no computador, e o progresso é salvo na sua conta.{" "}
              {c.in_plan ? "Este curso faz parte dos planos da Escola, com os outros cursos incluídos." : "Este curso é vendido à parte: você paga uma vez e ele fica na sua conta."}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {c.in_plan && <Link href="/escola#planos" className={`${btn} bg-black text-white hover:bg-[#2B2B30]`}>Conhecer os planos</Link>}
              {c.price_cents && (
                <Link href={`/aluno/assinar?curso=${c.id}`} className={`${btn} ${c.in_plan ? "bg-white hover:bg-[#E4E4E9]" : "bg-black text-white hover:bg-[#2B2B30]"}`}>
                  Comprar {c.in_plan ? "só este" : ""} por {brl(c.price_cents)}
                </Link>
              )}
            </div>
          </div>
          <StudentDrawing className="mx-auto w-[80%] max-w-[360px]" />
        </div>
      </section>

      {others.length > 0 && (
        <section className={`${wrap} py-14 md:py-24`}>
          <h2 className={h2}>Outros cursos</h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {others.map((o) => (
              <li key={o.id}>
                <Link href={`/escola/${o.slug}`} className="group block">
                  <Cover c={o} />
                  <h3 className="mt-3 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{o.title}</h3>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
