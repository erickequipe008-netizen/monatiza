// Regras das fotos do formulário da revista, iguais no navegador e no servidor.
export const PHOTO_BUCKET = "revista-fotos";
export const PHOTO_MAX = 5;
export const PHOTO_MAX_BYTES = 25 * 1024 * 1024;
export const PHOTO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** Alguns celulares não informam o tipo de fotos HEIC; nesse caso vale a extensão. */
export function photoType(file: { name: string; type: string }): string {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "heic" || ext === "heif" ? `image/${ext}` : "";
}
