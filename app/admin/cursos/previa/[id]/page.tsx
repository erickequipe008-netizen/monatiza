"use client";

import { use } from "react";
import CourseViewer from "@/components/journalist/CourseViewer";

/** O curso como o aluno vê, inclusive em rascunho. Nada é gravado. */
export default function PreviaPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  return <CourseViewer course={{ id, title: "Prévia" }} preview onClose={() => (window.history.length > 1 ? window.history.back() : window.close())} />;
}
