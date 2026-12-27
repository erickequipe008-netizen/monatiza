"use client";

import { Suspense, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CourseViewer from "@/components/journalist/CourseViewer";
import { useStudent } from "@/components/escola/StudentShell";

function Sala({ id }: { id: number }) {
  const router = useRouter();
  const start = Number(useSearchParams().get("aula")) || undefined;
  const { courses, reload, user } = useStudent();
  const c = courses.find((x) => x.id === id);
  return (
    <CourseViewer
      course={c ?? { id, title: "Curso" }}
      startLesson={start}
      studentName={(user.user_metadata?.name as string) || ""}
      onClose={() => {
        reload(); // atualiza o progresso dos cartões
        router.push(`/aluno/curso/${id}`);
      }}
      unlockHref={c && !c.in_plan ? `/aluno/assinar?curso=${id}` : "/aluno/assinar"}
      unlockLabel={c && !c.in_plan ? "Comprar curso" : "Ver planos"}
    />
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  return (
    <Suspense>
      <Sala id={id} />
    </Suspense>
  );
}
