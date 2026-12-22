import { NextResponse } from "next/server";
import { hiddenEditorias, MIN_CATEGORY_ARTICLES } from "@/lib/editorias";

// Editorias escondidas do menu (recalcula a cada 1 hora).
export const revalidate = 3600;

export async function GET() {
  const hidden = await hiddenEditorias();
  return NextResponse.json({ hidden, min: MIN_CATEGORY_ARTICLES });
}
