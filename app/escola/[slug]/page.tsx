import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Check, FileText, Lock, PlayCircle } from "lucide-react";
import { CourseCard } from "@/components/escola/Catalog";
import Cover from "@/components/escola/Cover";
import { publicCourse, publicCourses } from "@/lib/schoolServer";
import { hours, LEVELS } from "@/lib/lmsCore";
import { brl, plural } from "@/lib/school";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 300;

const load = cache(publicCourse);
const KIND: Record<string, string> = { pdf: "PDF", audio: "Áudio", texto: "Texto" };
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
  const { course: c, modules, info, instructor } = d;
  const facts = [c.level && LEVELS[c.level], hours(c.workload_minutes) && `${hours(c.workload_minutes)} de carga horária`, plural(c.lessons, "aula", "aulas"), info.certificate && "Com certificado"].filter(Boolean) as string[];
  const about = ([["Objetivo", info.objective], ["Para quem é", info.target_audience], ["Pré-requisitos", info.prerequisites]] as const).filter((x) => x[1]);
  const more = (await publicCourses().catch(() => [])).filter((x) => x.id !== c.id);
  const others = [...more.filter((x) => x.category === c.category), ...more.filter((x) => x.category !== c.category)].slice(0, 4);
  const btn = "inline-flex h-[52px] items-center justify-center rounded-full px-7 text-[15px] font-medium transition-colors md:px-8 md:text-[16px]";
  const h2 = "text-[32px] text-balance md:text-[46px]";
  const wrap = "mx-auto max-w-[1200px] px-5 md:px-8";

  return (
    <main className="bg-white">
      <section className="relative isolate flex min-h-[520px] items-end overflow-hidden text-white md:min-h-[620px]">
        {/* capa enviada (1080 x 1080) aparece inteira ao lado; o fundo é ela mesma, desfocada */}
        <Cover c={c} sizes="100vw" className={`!absolute -z-10 ${c.cover_url ? "-inset-16 blur-3xl" : "inset-0"}`} />
        <div className={`absolute inset-0 -z-10 ${c.cover_url ? "bg-black/70" : "bg-gradient-to-t from-black/85 via-black/35 to-black/15"}`} />
        <div className={`${wrap} w-full ${c.cover_url ? "grid items-center gap-9 py-12 md:grid-cols-[1.25fr_1fr] md:gap-16 md:py-20" : "pb-12 pt-32 md:pb-20"}`}>
          {c.cover_url && <Cover c={c} className="aspect-square w-full max-w-[340px] rounded-[24px] md:order-last md:max-w-none" />}
          <div>
          <h1 className={`max-w-[16ch] text-[44px] text-balance ${c.cover_url ? "md:text-[64px]" : "md:text-[80px]"}`}>{c.title}</h1>
          {c.description && <p className="mt-5 max-w-[54ch] text-[17px] leading-[1.55] text-white/90 md:text-[20px]">{c.description}</p>}
          <ul className="mt-6 flex flex-wrap gap-2 text-[14px]">{facts.map((x) => <li key={x} className="rounded-full bg-white/20 px-3.5 py-1.5 backdrop-blur">{x}</li>)}</ul>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href={modules.length ? "#conteudo" : "#comecar"} className={`${btn} bg-white text-[#1F1F1F] hover:bg-[#E1E3E1]`}>{modules.length ? "Ver o conteúdo" : "Quero este curso"}</a>
            <Link href={`/aluno/curso/${c.id}`} className="text-[16px] font-medium underline underline-offset-4">Já tenho acesso</Link>
          </div>
          </div>
        </div>
      </section>

      {(info.presentation || about.length > 0 || info.skills.length > 0) && (
        <section className={`${wrap} grid gap-10 pt-14 md:grid-cols-[1fr_1.6fr] md:gap-20 md:pt-24`}>
          <h2 className={h2}>Sobre o curso</h2>
          <div className="space-y-8 text-[17px] leading-relaxed text-[#444746]">
            {info.presentation && <p className="whitespace-pre-line">{info.presentation}</p>}
            {about.map(([t, x]) => <div key={t}><h3 className="text-[19px] font-medium text-[#1F1F1F]">{t}</h3><p className="mt-1.5 whitespace-pre-line">{x}</p></div>)}
            {info.skills.length > 0 && (
              <div>
                <h3 className="text-[19px] font-medium text-[#1F1F1F]">O que você vai desenvolver</h3>
                <ul className="mt-3 space-y-2">{info.skills.map((x) => <li key={x} className="flex gap-3"><Check size={20} className="mt-1 shrink-0 text-[#0B57D0]" /> {x}</li>)}</ul>
              </div>
            )}
          </div>
        </section>
      )}

      {modules.length > 0 && (
        <section id="conteudo" className={`${wrap} scroll-mt-[130px] grid gap-9 py-14 md:grid-cols-[1fr_1.6fr] md:gap-20 md:py-24`}>
          <div>
            <h2 className={h2}>Conteúdo do curso</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#444746]">
              {plural(modules.length, "módulo", "módulos")} com {plural(c.lessons, "aula", "aulas")}{info.materials > 0 ? ` e ${plural(info.materials, "material para baixar", "materiais para baixar")}` : ""}.
            </p>
          </div>
          <div className="space-y-3">
            {modules.map((m, i) => m.locked ? (
              <div key={m.id} className="flex items-center justify-between gap-6 rounded-[24px] bg-[#F0F4F9] px-5 py-5 text-[#5F6368] md:px-7">
                <span className="text-[18px] font-semibold">{m.title}</span>
                <Lock size={18} className="shrink-0" aria-label="Disponível para alunos" />
              </div>
            ) : (
              <details key={m.id} open={i === 0} className="group rounded-[24px] bg-[#F0F4F9] px-5 md:px-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="text-[18px] font-semibold">{m.title}</span>
                  <span className="shrink-0 text-[14px] text-[#5F6368]">{plural(m.lessons.length, "aula", "aulas")}</span>
                </summary>
                {m.description && <p className="pb-4 text-[15px] leading-relaxed text-[#444746]">{m.description}</p>}
                <ul className="space-y-3 pb-6 text-[16px]">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex items-center gap-3">
                      {l.kind === "pdf" ? <FileText size={17} className="shrink-0" /> : <PlayCircle size={17} className="shrink-0" />}
                      <span className="flex-1">{l.title}</span>
                      <span className="text-[14px] text-[#5F6368]">{l.minutes ? `${l.minutes} min` : KIND[l.kind] ?? "Vídeo"}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}

      {instructor && (
        <section className={`${wrap} grid gap-8 pb-14 md:grid-cols-[1fr_1.6fr] md:gap-20 md:pb-24`}>
          <h2 className={h2}>Quem ensina</h2>
          <div className="flex items-start gap-5">
            {instructor.photo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={instructor.photo_url} alt="" loading="lazy" className="size-20 shrink-0 rounded-full object-cover" />
            )}
            <div>
              <p className="text-[20px] font-medium">{instructor.name}</p>
              {instructor.role && <p className="text-[16px] text-[#5F6368]">{instructor.role}</p>}
              {instructor.bio && <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-[#444746]">{instructor.bio}</p>}
            </div>
          </div>
        </section>
      )}

      <section id="comecar" className="scroll-mt-[130px] bg-[#F0F4F9]">
        <div className={`${wrap} text-center`}>
          <div className="py-16 md:py-28">
            <h2 className={h2}>Assista no seu ritmo</h2>
            <p className="mx-auto mt-4 max-w-[54ch] text-[17px] leading-relaxed text-[#444746]">
              As aulas ficam no seu painel, no celular e no computador, e o progresso é salvo na sua conta.{" "}
              {c.is_free ? "Este curso é gratuito: basta criar sua conta." : c.in_plan ? "Este curso faz parte dos planos da Escola, com os outros cursos incluídos." : "Este curso é vendido à parte: você paga uma vez e ele fica na sua conta."}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {c.is_free && <Link href={`/aluno/curso/${c.id}`} className={`${btn} bg-[#1F1F1F] text-white hover:bg-[#444746]`}>Começar grátis</Link>}
              {!c.is_free && c.in_plan && <Link href="/escola#planos" className={`${btn} bg-[#1F1F1F] text-white hover:bg-[#444746]`}>Conhecer os planos</Link>}
              {!c.is_free && c.price_cents && (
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
