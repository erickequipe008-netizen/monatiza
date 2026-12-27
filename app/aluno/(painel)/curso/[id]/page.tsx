"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CourseViewer from "@/components/journalist/CourseViewer";
import { useStudent } from "@/components/escola/StudentShell";

export default function AulaPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const router = useRouter();
  const { courses, reload, user } = useStudent();
  const c = courses.find((x) => x.id === id);

  if (!c)
    return (
      <div className="py-10">
        <h1 className="text-[44px]">Curso não encontrado</h1>
        <Link href="/aluno" className="mt-4 inline-block text-[16px] underline underline-offset-4">Voltar para meus cursos</Link>
      </div>
    );
  return (
    <CourseViewer
      course={c}
      studentName={(user.user_metadata?.name as string) || ""}
      onClose={() => {
        reload(); // atualiza a barra de progresso
        router.push("/aluno");
      }}
      unlockHref={c.in_plan ? "/aluno/assinar" : `/aluno/assinar?curso=${c.id}`}
      unlockLabel={c.in_plan ? "Ver planos" : "Comprar curso"}
    />
  );
}
