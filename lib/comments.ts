/** Comentários das matérias: tipos e regras usados na página e no servidor. */
export const COMMENT_MAX = 1000;

export type ArticleComment = {
  id: number;
  parent_id: number | null;
  content: string;
  created_at: string;
  author: { name: string; handle: string | null; avatar: string | null; verified: boolean; tier: string | null };
  likes: number;
  liked: boolean;
  mine: boolean;
};

/** `me`: "visitante" sem login; "sem_perfil" logado, mas ainda sem perfil do app. */
export type CommentsPage = {
  open: boolean;
  total: number;
  comments: ArticleComment[];
  next: number | null;
  me: "visitante" | "sem_perfil" | "ok";
  admin: boolean;
};

const BLOCKED = [
  "arrombad[oa]s?", "babacas?", "boquete", "buceta", "caralho", "cuz(ao|inho)", "desgracad[oa]s?", "fdp", "foder", "fodase", "foda-se",
  "filh[oa] da puta", "macac[oa]s?", "merda", "otari[oa]s?", "piranha", "piroca", "porra", "put[ao]s?", "retardad[oa]s?", "vagabund[oa]s?",
  "viad[oa]s?", "vadia", "vai se f[uo]der", "vsf", "vtnc",
];
const BLOCKED_RE = new RegExp(`(^|[^a-z0-9])(${BLOCKED.join("|")})(?![a-z0-9])`, "i");
const LINK_RE = /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|br|io|me|ly|xyz|site|online|shop|store|info|link|top|club)\b/i;

/** Texto limpo ou o motivo de não poder publicar. */
export function checkComment(raw: unknown): { text: string } | { error: string } {
  const text = String(raw ?? "").replace(/\r\n?/g, "\n").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!text) return { error: "Escreva um comentário." };
  if (text.length > COMMENT_MAX) return { error: `O comentário pode ter até ${COMMENT_MAX} caracteres.` };
  if (LINK_RE.test(text)) return { error: "Links não são permitidos nos comentários." };
  if (BLOCKED_RE.test(text.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) return { error: "Revise o texto: há palavras que não são permitidas." };
  return { text };
}
