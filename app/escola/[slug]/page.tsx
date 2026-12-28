import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { publicCourses } from "@/lib/schoolServer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

/** As informações do curso ficam no painel; links antigos do portal levam para lá. */
export default async function CursoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = (await publicCourses()).find((x) => x.slug === slug);
  if (!c) notFound();
  redirect(`/aluno/curso/${c.id}`);
}
