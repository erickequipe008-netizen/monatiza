"use client";

import Rows from "@/components/escola/Rows";
import { useStudent } from "@/components/escola/StudentShell";
import { dateBR } from "@/lib/school";

export default function CertificadosPage() {
  const { completions, certificates } = useStudent();
  return (
    <>
      <h1 className="text-[24px]">Certificados</h1>
      {completions.length ? (
        <Rows
          rows={completions.map((c) => {
            const cert = certificates.find((x) => x.course_title === c.course_title);
            return {
              key: c.course_title + c.completed_at,
              title: c.course_title,
              sub: `Concluído em ${dateBR(c.completed_at)}`,
              side: cert ? <a href={`/certificado/${cert.code}`} target="_blank" className="text-[15px] font-semibold underline underline-offset-4">Ver certificado</a> : null,
            };
          })}
        />
      ) : (
        <p className="mt-3 text-[16px] text-[#5B6065]">Os cursos que você concluir aparecem aqui.</p>
      )}
    </>
  );
}
