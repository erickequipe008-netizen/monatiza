export type CourseRow = {
  id: number;
  title: string;
  description: string | null;
  kind: "pdf" | "video" | "youtube" | string;
  file_path: string | null;
  file_size: number | null;
  youtube_id: string | null;
  cover_url?: string | null;
  /** false = rascunho (só o admin vê) */
  published?: boolean | null;
  /** Escola de Negócios */
  audience?: "colunistas" | "alunos" | "todos" | null;
  slug?: string | null;
  category?: string | null;
  in_plan?: boolean | null;
  price_cents?: number | null;
  status?: "rascunho" | "revisao" | "publicado" | "arquivado" | null;
  is_free?: boolean | null;
  /** quantas aulas o curso tem (0 = curso antigo, de um arquivo só) */
  lessons_count?: number;
  created_at: string;
};

export type LessonKind = "video" | "pdf" | "youtube" | "audio" | "texto";

export type LessonRow = {
  id: number;
  course_id: number;
  module_id: number;
  title: string;
  description?: string | null;
  kind: LessonKind | string;
  file_path?: string | null;
  file_size?: number | null;
  youtube_id?: string | null;
  position: number;
};

export type ModuleRow = {
  id: number;
  course_id: number;
  title: string;
  position: number;
  lessons: LessonRow[];
};

/** Tipo da aula a partir do arquivo escolhido (PDF ou vídeo); null = não aceito. */
export function lessonKindOf(file: File): "pdf" | "video" | "audio" | null {
  if (file.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)) return "audio";
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return "pdf";
  if (file.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(file.name)) return "video";
  return null;
}

/** Título da aula a partir do nome do arquivo ("01-introducao_ao-tema.mp4" → "01 introducao ao tema"). */
export const titleFromFile = (name: string) =>
  name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "Aula";

/** Curso cujo conteúdo é um link externo (PDF ou vídeo hospedado em outro lugar). */
export const isExternal = (c: Pick<CourseRow, "file_path">) => /^https?:\/\//i.test(c.file_path || "");

/** Link direto de vídeo que o navegador toca sozinho (mp4, webm…). */
export const isDirectVideo = (url: string) => /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url);

export function formatSize(bytes?: number | null) {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const KIND_TEXT: Record<string, string> = { pdf: "PDF", video: "Vídeo", youtube: "Vídeo" };
