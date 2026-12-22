/**
 * Auditoria editorial (admin → Auditoria). Regras automáticas sobre o texto
 * das matérias. São critérios internos da Monatiza para achar textos que
 * precisam de revisão — não são regras do Google.
 */

export const SHORT_WORDS = 300; // abaixo disso: "texto curto" (critério nosso)
export const SIMILAR_THRESHOLD = 0.5; // semelhança estimada entre textos (0–1)

export type AuditAlert = "curto" | "sem_fonte" | "residuo_ia" | "numero_titulo" | "parecido";

export const ALERT_LABEL: Record<AuditAlert, string> = {
  curto: `Texto curto (< ${SHORT_WORDS} palavras)`,
  sem_fonte: "Sem fonte",
  residuo_ia: "Resíduo de IA",
  numero_titulo: "Título promete outro número de itens",
  parecido: "Muito parecido com outra matéria",
};

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** Texto puro da matéria (sem HTML e sem os marcadores de vídeo/crédito). */
export function plainBody(html: string): string {
  return decode(
    (html || "")
      .replace(/<div\s+data-(?:youtube|credit)="[^"]*"[^>]*>\s*<\/div>/gi, " ")
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|h[1-6]|li|div|blockquote)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .trim();
}

export const wordCount = (text: string) => (text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;

/** Tem fonte? Link externo no texto ou menção "Fonte(s):" / "Segundo …" com link. */
export function hasSource(html: string): boolean {
  const external = /<a\s[^>]*href=["']https?:\/\/(?!(?:www\.)?monatiza\.com)[^"']+["']/i.test(html || "");
  const mention = /\bfontes?\s*:/i.test(plainBody(html));
  return external || mention;
}

/** Crédito da foto preenchido (marcador gravado pelo editor). */
export const hasPhotoCredit = (html: string) => /<div\s+data-credit="[^"]+"/i.test(html || "");

/** Restos de texto colado de assistentes de IA. Devolve o que achou. */
export function aiResidue(html: string): string[] {
  const raw = html || "";
  const text = plainBody(raw);
  const found = new Set<string>();
  const checks: [RegExp, string][] = [
    [/oaicite/i, "oaicite"],
    [/contentReference/i, "contentReference"],
    [/utm_source=chatgpt\.com/i, "utm_source=chatgpt.com"],
    [/turn\d+(?:search|news|view)\d+/i, "marcador turnNsearch"],
    [/【\d+[†:][^】]*】/, "citação 【…】"],
  ];
  for (const [re, label] of checks) if (re.test(raw)) found.add(label);
  // "Google Cloud Blog +1", "Reuters +2": nome de site seguido de +N (chip de fontes do ChatGPT)
  const plus = text.match(/(?:[A-ZÀ-Ú][\p{L}.&-]*\s){0,4}[A-ZÀ-Ú][\p{L}.&-]*\s\+\d{1,2}\b(?!\s*(?:%|°|pontos|p\.p\.|bilh|milh|mil\b))/u);
  if (plus) found.add(`"${plus[0].trim()}"`);
  return [...found];
}

/**
 * Título que promete N itens ("9 benefícios do chá preto…") e o texto entrega
 * outra quantidade. Conta subtítulos numerados (1., 2) …); se não houver, os
 * itens de lista numerada; se não houver, os subtítulos.
 */
export function titleCountMismatch(title: string, html: string): { promised: number; found: number } | null {
  const m = (title || "").match(/(?:^|\s)(\d{1,2})\s+(?!de\s|anos\b|mil\b|%|vezes\b|horas?\b|dias?\b|meses\b|minutos\b)[\p{L}]/u);
  if (!m) return null;
  const promised = Number(m[1]);
  if (promised < 2 || promised > 50) return null;
  const headings = [...(html || "").matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi)].map((x) => plainBody(x[1]));
  const numbered = headings.filter((h) => /^\s*\d{1,2}\s*[.)\-–—:]/.test(h)).length;
  const olItems = [...(html || "").matchAll(/<ol[^>]*>([\s\S]*?)<\/ol>/gi)].reduce(
    (n, x) => n + (x[1].match(/<li[\s>]/gi) || []).length,
    0
  );
  const found = numbered || olItems || headings.length;
  if (!found || found === promised) return null;
  return { promised, found };
}

/* ── Semelhança entre textos (MinHash sobre trechos de 5 palavras) ── */

const HASHES = 64;
const SEEDS = Array.from({ length: HASHES }, (_, i) => (i + 1) * 0x9e3779b1);

function hash32(str: string, seed: number) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

/** Assinatura do texto; null para textos curtos demais para comparar. */
export function signature(text: string): Uint32Array | null {
  const words = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/[a-z0-9]+/g);
  if (!words || words.length < 40) return null;
  const sig = new Uint32Array(HASHES).fill(0xffffffff);
  for (let i = 0; i + 5 <= words.length; i++) {
    const sh = words.slice(i, i + 5).join(" ");
    for (let k = 0; k < HASHES; k++) {
      const v = hash32(sh, SEEDS[k]);
      if (v < sig[k]) sig[k] = v;
    }
  }
  return sig;
}

export function similarity(a: Uint32Array, b: Uint32Array) {
  let eq = 0;
  for (let k = 0; k < HASHES; k++) if (a[k] === b[k]) eq++;
  return eq / HASHES;
}
