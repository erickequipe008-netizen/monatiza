import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PrintButton from "@/components/escola/PrintButton";
import { schoolFont } from "@/components/escola/font";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hours } from "@/lib/lmsCore";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Certificado", robots: { index: false, follow: false } };

const date = (d: string) => new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

/** Certificado e validação: quem tem o código confere os dados aqui. */
export default async function CertificadoPage({ params }: { params: Promise<{ codigo: string }> }) {
  const code = decodeURIComponent((await params).codigo).toUpperCase();
  if (!/^[A-Z0-9-]{8,20}$/.test(code)) notFound();
  const { data: c } = await supabaseAdmin
    .from("course_certificates")
    .select("code, student_name, course_title, institution, issuer, workload_minutes, completed_at, issued_at")
    .eq("code", code)
    .maybeSingle();
  if (!c) notFound();
  return (
    <main className={`${schoolFont} flex min-h-screen flex-col items-center justify-center gap-6 bg-[#F0F4F9] p-4 text-[#1F1F1F] print:min-h-0 print:bg-white print:p-0`}>
      <style>{`@page { size: A4 landscape; margin: 0 } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact } }`}</style>
      <article className="flex w-full max-w-[1060px] flex-col bg-white p-7 md:aspect-[297/210] md:p-16 print:aspect-auto print:h-[210mm] print:max-w-none print:p-[18mm]">
        <p className="text-[18px] font-semibold tracking-[-0.02em]">{c.institution}</p>
        <div className="my-12 md:my-auto">
          <p className="text-[17px] text-[#444746]">Certificamos que</p>
          <h1 className="mt-2 text-[38px] md:text-[60px]">{c.student_name}</h1>
          <p className="mt-6 max-w-[54ch] text-[18px] leading-relaxed text-[#444746] md:text-[20px]">
            concluiu o curso <b className="font-semibold text-[#1F1F1F]">{c.course_title}</b>, com carga horária de {hours(c.workload_minutes)}, em {date(c.completed_at)}.
          </p>
        </div>
        <footer className="flex flex-wrap items-end justify-between gap-6 border-t border-[#E1E3E1] pt-6 text-[14px] text-[#444746]">
          <p><span className="block text-[16px] font-semibold text-[#1F1F1F]">{c.issuer}</span>Responsável pela emissão, em {date(c.issued_at)}</p>
          <p className="md:text-right"><span className="block text-[16px] font-semibold text-[#1F1F1F]">{c.code}</span>Confira em {SITE_URL.replace("https://", "")}/certificado/{c.code}</p>
        </footer>
      </article>
      <PrintButton />
    </main>
  );
}
