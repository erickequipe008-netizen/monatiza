export type CourseRow = {
  id: number;
  title: string;
  description: string | null;
  kind: "pdf" | "video" | "youtube" | string;
  file_path: string | null;
  file_size: number | null;
  youtube_id: string | null;
  cover_url?: string | null;
  created_at: string;
};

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
