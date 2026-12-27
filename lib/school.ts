// Escola de Negócios: dados usados no site e no painel (sem segredos).
export const SCHOOL_NAME = "Escola de Negócios";

export type PlanKey = "mensal" | "anual";

/** Valores em centavos. O anual é cobrado de uma vez e vale 12 meses. */
export const SCHOOL_PLANS = {
  mensal: { key: "mensal", name: "Mensal", perMonth: 4990, charge: 4990 },
  anual: { key: "anual", name: "Anual", perMonth: 2990, charge: 2990 * 12 },
} as const;

export const SCHOOL_THEMES = ["Negócios", "Inteligência Artificial", "Tecnologia", "Saúde"] as const;

/** Cor de cada tema (lombadas da página inicial e capas sem imagem). */
export const THEME_COLORS: Record<string, { bg: string; fg: string }> = {
  "Negócios": { bg: "#FFD84A", fg: "#14211D" },
  "Inteligência Artificial": { bg: "#9CCBF5", fg: "#14211D" },
  "Tecnologia": { bg: "#FF8A65", fg: "#14211D" },
  "Saúde": { bg: "#BFE3C6", fg: "#14211D" },
};
export const themeColor = (c?: string | null) => THEME_COLORS[c || ""] ?? { bg: "#1F5A4A", fg: "#FFFFFF" };

export const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");

/** Curso como o aluno vê (nunca inclui caminho de arquivo nem id de vídeo). */
export type SchoolCourse = {
  id: number;
  slug: string | null;
  title: string;
  description: string | null;
  cover_url: string | null;
  category: string | null;
  in_plan: boolean;
  price_cents: number | null;
  lessons: number;
  created_at: string;
};

export type StudentCourse = SchoolCourse & { open: boolean; done: number };

export type StudentPlan = {
  plan: PlanKey | null;
  status: "none" | "pending" | "active" | "past_due" | "canceled";
  active: boolean;
  until: string | null;
  canceling: boolean;
};

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const dateBR = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

/** Só aceita caminhos internos em ?next= (evita mandar o aluno para outro site). */
export const safeNext = (n: string | null | undefined, fallback = "/aluno") =>
  n && /^\/(?![/\\])/.test(n) ? n : fallback;
