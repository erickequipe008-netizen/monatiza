import { randomBytes } from "node:crypto";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { requireAdmin, requireUser } from "@/lib/adminServer";
import { audienceOf, canOpen, getAccess, type Access } from "@/lib/schoolServer";
import { progressOf, type Lesson, type Material, type Module, type Progress, type Quiz } from "@/lib/lmsCore";

type Row = Record<string, unknown>;
export const INSTITUTION = "Escola de Negócios da Monatiza";

/** Lê todas as páginas (a API do banco devolve no máximo 1000 linhas por vez). */
export async function fetchAll<T = Row>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) return out; // tabela ainda não criada: segue sem os recursos novos
    const rows = (data || []) as T[];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export type Tree = { modules: Module[]; materials: Material[]; quizzes: Quiz[] };

/** Árvore de vários cursos de uma vez: módulos com aulas, materiais e avaliações. */
export async function treesOf(courseIds: number[]): Promise<Map<number, Tree>> {
  const map = new Map<number, Tree>(courseIds.map((id) => [id, { modules: [], materials: [], quizzes: [] }]));
  if (!courseIds.length) return map;
  const all = (table: string) =>
    fetchAll((a, b) => db.from(table).select("*").in("course_id", courseIds).order("position").order("id").range(a, b));
  const [mods, less, mats, quizzes] = await Promise.all([
    all("course_modules"),
    all("course_lessons"),
    all("course_materials"),
    fetchAll((a, b) => db.from("course_quizzes").select("*").in("course_id", courseIds).order("id").range(a, b)),
  ]);
  const byModule = new Map<number, Lesson[]>();
  for (const l of less) byModule.set(l.module_id as number, [...(byModule.get(l.module_id as number) || []), l as unknown as Lesson]);
  for (const m of mods) map.get(m.course_id as number)?.modules.push({ ...m, lessons: byModule.get(m.id as number) || [] } as unknown as Module);
  for (const m of mats) map.get(m.course_id as number)?.materials.push(m as unknown as Material);
  for (const q of quizzes) map.get(q.course_id as number)?.quizzes.push(q as unknown as Quiz);
  return map;
}
export const treeOf = async (id: number) => (await treesOf([id])).get(id)!;

/** Só o que o aluno pode ver: publicado e, no módulo, com alguma aula. */
export function visible(t: Tree): Tree {
  const modules = t.modules
    .filter((m) => m.published !== false)
    .map((m) => ({ ...m, lessons: m.lessons.filter((l) => l.published !== false) }))
    .filter((m) => m.lessons.length);
  const mods = new Set(modules.map((m) => m.id));
  const less = new Set(modules.flatMap((m) => m.lessons.map((l) => l.id)));
  return {
    modules,
    materials: t.materials.filter((x) => (x.lesson_id ? less.has(x.lesson_id) : mods.has(x.module_id!))),
    quizzes: t.quizzes.filter((q) => q.published !== false && (q.module_id === null || mods.has(q.module_id))),
  };
}

export async function doneOf(userId: string) {
  const [a, b] = await Promise.all([
    fetchAll<{ lesson_id: number }>((x, y) => db.from("lesson_progress").select("lesson_id").eq("user_id", userId).order("lesson_id").range(x, y)),
    fetchAll<{ quiz_id: number }>((x, y) => db.from("quiz_attempts").select("quiz_id").eq("user_id", userId).eq("passed", true).order("id").range(x, y)),
  ]);
  return { lessons: new Set(a.map((r) => r.lesson_id)), quizzes: new Set(b.map((r) => r.quiz_id)) };
}

export const progressFor = (c: Row, t: Tree, d: { lessons: Set<number>; quizzes: Set<number> }): Progress =>
  progressOf(t.modules, t.quizzes, d.lessons, d.quizzes, c.sequential === true);

// ── Quem está pedindo ─────────────────────────────────────────────

export type Viewer = { userId: string; course: Row; access: Access | null; unlocked: boolean; preview: boolean };

/**
 * Usuário + curso + permissão, usado por todas as rotas de aula.
 * Com ?previa=1 o admin vê o curso como aluno, inclusive em rascunho.
 */
export async function viewerOf(req: Request, courseId: number): Promise<Viewer | { error: string; status: number }> {
  const preview = new URL(req.url).searchParams.get("previa") === "1";
  const user = preview ? await requireAdmin(req) : await requireUser(req);
  if (!user) return { error: preview ? "Acesso negado" : "Entre na sua conta.", status: preview ? 403 : 401 };
  const { data } = await db.from("courses").select("*").eq("id", courseId).maybeSingle();
  const course = data as Row | null;
  if (!course || (course.published === false && !preview)) return { error: "Curso não encontrado", status: 404 };
  if (preview) return { userId: user.id, course, access: null, unlocked: true, preview };
  const access = await getAccess(user.id);
  const unlocked = canOpen(course, access);
  if (!unlocked && audienceOf(course) === "alunos" && !course.slug) return { error: "Curso não encontrado", status: 404 };
  return { userId: user.id, course, access, unlocked, preview };
}

/** Curso do item (aula, material ou avaliação) e se o módulo já está liberado. */
export async function moduleLocked(v: Viewer, moduleId: number | null): Promise<boolean> {
  if (v.preview || v.course.sequential !== true) return false;
  const t = visible(await treeOf(v.course.id as number));
  const p = progressFor(v.course, t, await doneOf(v.userId));
  // avaliação final: espera todos os módulos
  if (moduleId === null) return Object.values(p.modules).some((m) => !m.complete);
  return p.modules[moduleId]?.locked ?? false;
}

export async function touchEnrollment(userId: string, courseId: number, lessonId?: number) {
  await db.from("course_enrollments").upsert(
    { user_id: userId, course_id: courseId, last_access_at: new Date().toISOString(), ...(lessonId ? { last_lesson_id: lessonId } : {}) },
    { onConflict: "user_id,course_id" }
  );
}

/** Recalcula e, se terminou, registra a conclusão uma única vez. */
export async function refreshCompletion(userId: string, course: Row): Promise<Progress> {
  const t = visible(await treeOf(course.id as number));
  const p = progressFor(course, t, await doneOf(userId));
  if (p.complete)
    await db.from("course_completions").upsert(
      { user_id: userId, course_id: course.id, course_title: course.title, workload_minutes: course.workload_minutes ?? null, lessons: p.required },
      { onConflict: "user_id,course_id", ignoreDuplicates: true }
    );
  return p;
}

// ── Certificado ───────────────────────────────────────────────────

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sem letras que se confundem
const newCode = () => {
  const b = randomBytes(12);
  const s = Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("");
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
};

export async function issueCertificate(userId: string, course: Row, name: string): Promise<{ code?: string; error?: string }> {
  const { data: old } = await db.from("course_certificates").select("code").eq("user_id", userId).eq("course_id", course.id).maybeSingle();
  if (old) return { code: old.code as string };
  if (course.certificate_enabled !== true || !course.workload_minutes || !course.certificate_issuer) return { error: "Este curso não emite certificado." };
  await refreshCompletion(userId, course);
  const { data: end } = await db.from("course_completions").select("*").eq("user_id", userId).eq("course_id", course.id).maybeSingle();
  if (!end) return { error: "Conclua o curso para emitir o certificado." };
  const { data, error } = await db
    .from("course_certificates")
    .insert({
      code: newCode(),
      user_id: userId,
      course_id: course.id,
      student_name: name,
      course_title: end.course_title,
      institution: INSTITUTION,
      issuer: course.certificate_issuer,
      workload_minutes: end.workload_minutes || course.workload_minutes,
      completed_at: end.completed_at,
    })
    .select("code")
    .single();
  return error ? { error: "Não foi possível emitir o certificado. Tente de novo." } : { code: data.code as string };
}

// ── Revisão antes de publicar ─────────────────────────────────────

/** Tudo o que falta para o curso ir ao ar. Lista vazia = pronto. */
export async function publishIssues(course: Row, t: Tree): Promise<string[]> {
  const out: string[] = [];
  if (!String(course.title || "").trim()) out.push("O curso está sem título.");
  if (!String(course.description || "").trim()) out.push("O curso está sem descrição.");
  if (audienceOf(course) !== "colunistas" && course.in_plan === false && !course.price_cents && course.is_free !== true)
    out.push("Defina como o aluno acessa: plano, preço avulso ou gratuito.");
  if (course.certificate_enabled === true && (!course.workload_minutes || !course.certificate_issuer))
    out.push("O certificado precisa de carga horária e responsável pela emissão.");

  const files: { path: string; where: string }[] = [];
  const single = !!(course.file_path || course.youtube_id);
  const mods = t.modules.filter((m) => m.published !== false);
  const lessons = mods.flatMap((m) => m.lessons.filter((l) => l.published !== false));
  if (!lessons.length && !single) out.push("Adicione pelo menos uma aula publicada.");
  for (const m of mods) {
    if (!m.title.trim()) out.push("Há um módulo sem título.");
    if (lessons.length && !m.lessons.some((l) => l.published !== false)) out.push(`O módulo "${m.title}" não tem aula publicada.`);
  }
  for (const l of lessons as (Lesson & Row)[]) {
    if (!l.title.trim()) out.push("Há uma aula sem título.");
    const has = l.kind === "youtube" ? !!l.youtube_id : l.kind === "texto" ? !!String(l.body || "").trim() : !!l.file_path;
    if (!has) out.push(`A aula "${l.title}" está sem conteúdo.`);
    if (l.file_path) files.push({ path: String(l.file_path), where: `A aula "${l.title}"` });
  }
  if (single && !lessons.length && course.file_path) files.push({ path: String(course.file_path), where: "O curso" });
  for (const x of visible(t).materials as (Material & Row)[]) files.push({ path: String(x.file_path), where: `O material "${x.title}"` });
  for (const q of t.quizzes.filter((x) => x.published !== false)) {
    const { count } = await db.from("quiz_questions").select("id", { count: "exact", head: true }).eq("quiz_id", q.id);
    if (!count) out.push(`A avaliação "${q.title}" está sem perguntas.`);
  }

  await Promise.all(
    files.map(async (f) => {
      if (/^https?:\/\//i.test(f.path)) {
        const r = await fetch(f.path, { method: "HEAD", signal: AbortSignal.timeout(8000) }).catch(() => null);
        // 403 e 405 são comuns em sites que não aceitam conferência automática: não bloqueia
        if (!r || [404, 410].includes(r.status) || r.status >= 500) out.push(`${f.where} tem um link que não abre.`);
      } else {
        const { error } = await db.storage.from("cursos").createSignedUrl(f.path, 60);
        if (error) out.push(`${f.where} tem um arquivo que não está mais no armazenamento.`);
      }
    })
  );
  return [...new Set(out)];
}

export async function audit(actor: string, action: string, courseId: number | null, detail?: unknown) {
  const { error } = await db.from("course_audit").insert({ actor, action, course_id: courseId, detail: detail ?? null });
  if (error) console.error("escola auditoria:", error.message);
}
