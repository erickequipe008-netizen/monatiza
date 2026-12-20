/**
 * Extras da matéria guardados no próprio conteúdo — sem coluna nova no banco.
 *
 * No início do HTML ficam marcadores invisíveis:
 *   <div data-youtube="ID" data-pos="meio|final"></div>  → vídeo incorporado
 *   <div data-credit="Foto: Fulano / Agência"></div>       → crédito da foto de capa
 *
 * Os editores tiram os marcadores para campos próprios ao abrir e os devolvem
 * ao salvar; a página da matéria lê e mostra cada coisa no lugar certo.
 * Em qualquer outra tela os marcadores são <div> vazios (não aparecem).
 */

export type VideoPos = "meio" | "final";

export type ArticleMeta = {
  videoId: string | null;
  videoPos: VideoPos;
  credit: string;
};

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIDEO_RE = /<div\s+data-youtube="([A-Za-z0-9_-]{11})"(?:\s+data-pos="(meio|final)")?\s*>\s*<\/div>/i;
const CREDIT_RE = /<div\s+data-credit="([^"]*)"\s*>\s*<\/div>/i;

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

const escapeAttr = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const unescapeAttr = (t: string) =>
  t.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Separa os marcadores (vídeo e crédito) do restante do HTML. */
export function extractMeta(html?: string | null): ArticleMeta & { html: string } {
  let s = html || "";
  let videoId: string | null = null;
  let videoPos: VideoPos = "meio";
  let credit = "";

  const v = s.match(VIDEO_RE);
  if (v) {
    videoId = v[1];
    videoPos = (v[2] as VideoPos) || "meio";
    s = s.replace(VIDEO_RE, "");
  }
  const c = s.match(CREDIT_RE);
  if (c) {
    credit = unescapeAttr(c[1]);
    s = s.replace(CREDIT_RE, "");
  }
  return { videoId, videoPos, credit, html: s.replace(/^\s+/, "") };
}

/** Recoloca os marcadores no início do HTML (os vazios não são gravados). */
export function withMeta(html: string, meta: Partial<ArticleMeta>): string {
  const clean = extractMeta(html).html;
  let head = "";
  if (meta.videoId) head += `<div data-youtube="${meta.videoId}" data-pos="${meta.videoPos === "final" ? "final" : "meio"}"></div>`;
  const credit = (meta.credit || "").trim();
  if (credit) head += `<div data-credit="${escapeAttr(credit)}"></div>`;
  return head + clean;
}

export const youtubeEmbedUrl = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
