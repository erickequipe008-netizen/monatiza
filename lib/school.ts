// Escola de Negócios: dados usados no site e no painel (sem segredos).
export const SCHOOL_NAME = "Escola de Negócios";

export type PlanKey = "mensal" | "anual";

/** Valores em centavos. O anual é cobrado de uma vez e vale 12 meses. */
export const SCHOOL_PLANS = {
  mensal: { key: "mensal", name: "Mensal", perMonth: 4990, charge: 4990 },
  anual: { key: "anual", name: "Anual", perMonth: 2990, charge: 2990 * 12 },
} as const;

/** Teste grátis: sem cartão, um curso por conta. */
export const TRIAL_DAYS = 7;

export const SCHOOL_THEMES = ["Negócios", "Inteligência Artificial", "Tecnologia", "Saúde"] as const;

/** Fotos de cada tema em /public/escola (nome do arquivo e quantas existem). */
const THEME_PHOTOS: Record<string, [string, number]> = {
  "Negócios": ["negocios", 4],
  "Inteligência Artificial": ["ia", 3],
  "Tecnologia": ["tecnologia", 3],
  "Saúde": ["saude", 3],
};
/** Foto do tema. A semente (id do curso) mantém sempre a mesma foto no mesmo curso. */
export function themePhoto(theme?: string | null, seed = 0): string {
  const [name, n] = THEME_PHOTOS[theme || ""] ?? ["", 0];
  return n ? `/escola/${name}-${(seed % n) + 1}.jpg` : "/escola/estudo.jpg";
}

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
  is_free?: boolean;
  level?: "iniciante" | "intermediario" | "avancado" | null;
  workload_minutes?: number | null;
};

/** Curso real usado para mostrar a plataforma na página inicial. */
export type Featured = {
  course: SchoolCourse;
  materials: number;
  modules: { id: number; title: string; lessons: { id: number; title: string; kind: string; minutes: number | null }[] }[];
};
export type Showcase = { courses: SchoolCourse[]; featured: Featured | null };

export type CourseInfo = {
  presentation: string | null;
  objective: string | null;
  target_audience: string | null;
  prerequisites: string | null;
  skills: string[];
  instructor: { name: string; role: string | null; bio: string | null; photo_url: string | null } | null;
};

/** done/required e pct contam só as aulas obrigatórias. */
export type StudentCourse = SchoolCourse & {
  open: boolean;
  /** aberto só pelo teste grátis (ainda pode ser comprado) */
  trial: boolean;
  done: number;
  required: number;
  pct: number;
  complete: boolean;
  /** data da conclusão registrada (não muda se o curso for editado) */
  completed_at: string | null;
};

export type StudentCertificate = { code: string; course_id: number | null; course_title: string; issued_at: string };
export type StudentTrack = {
  id: number;
  title: string;
  description: string | null;
  level: string | null;
  goal: string | null;
  pct: number;
  items: { type: "curso" | "modulo" | "aula"; title: string; course_id: number; course_title: string; done: boolean; open: boolean }[];
};

export type StudentPlan = {
  plan: PlanKey | null;
  status: "none" | "pending" | "active" | "past_due" | "canceled";
  active: boolean;
  until: string | null;
  canceling: boolean;
  /** teste grátis: um curso escolhido pelo aluno, por TRIAL_DAYS dias */
  trial: { course_id: number; until: string; active: boolean } | null;
  /** nunca teve plano nem teste */
  canTrial: boolean;
};

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const dateBR = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

/** Só aceita caminhos internos em ?next= (evita mandar o aluno para outro site). */
export const safeNext = (n: string | null | undefined, fallback = "/aluno") =>
  n && /^\/(?![/\\])/.test(n) ? n : fallback;
