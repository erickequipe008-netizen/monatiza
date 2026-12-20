/**
 * Vídeo do YouTube no topo da matéria — sem coluna nova no banco.
 * O vídeo é guardado como um marcador invisível no início do próprio
 * conteúdo (`<div data-youtube="ID"></div>`). Os editores tiram o marcador
 * para o campo "Vídeo do YouTube" ao abrir e o devolvem ao salvar; a página
 * da matéria o lê e mostra o player no lugar da foto de capa.
 */

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const MARKER_RE = /<div\s+data-youtube="([A-Za-z0-9_-]{11})"\s*>\s*<\/div>/i;

/** Aceita link (watch, youtu.be, shorts, live, embed), código <iframe> ou o ID. */
export function parseYouTubeId(input?: string | null): string | null {
  const s = (input || "").trim();
  if (!s) return null;
  if (ID_RE.test(s)) return s;
  const src = s.match(/src=["']([^"']+)["']/i)?.[1] || s;
  const m =
    src.match(/[?&]v=([A-Za-z0-9_-]{11})/) ||
    src.match(/youtu\.be\/([A-Za-z0-9_-]{11})/) ||
    src.match(/\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** Separa o marcador do vídeo do restante do HTML. */
export function extractVideo(html?: string | null): { videoId: string | null; html: string } {
  const s = html || "";
  const m = s.match(MARKER_RE);
  if (!m) return { videoId: null, html: s };
  return { videoId: m[1], html: s.replace(MARKER_RE, "").replace(/^\s+/, "") };
}

/** Recoloca o marcador no início do HTML (ou remove, se não houver vídeo). */
export function withVideo(html: string, videoId: string | null): string {
  const clean = extractVideo(html).html;
  return videoId ? `<div data-youtube="${videoId}"></div>${clean}` : clean;
}

export const youtubeEmbedUrl = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
