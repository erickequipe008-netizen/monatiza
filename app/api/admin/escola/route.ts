import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { isSetupMissing, requireAdmin } from "@/lib/adminServer";
import { audit, doneOf, fetchAll, progressFor, publishIssues, refreshCompletion, treeOf, visible } from "@/lib/lms";
import { LEVELS, STATUSES, type AnswerRecord } from "@/lib/lmsCore";

export const runtime = "nodejs";

type Row = Record<string, unknown>;
const no = (error: string, status = 400, extra?: object) => NextResponse.json({ error, ...extra }, { status });
const HINT = "Rode supabase/migrations/0039_arvore_educacional.sql no Supabase.";
class Fail extends Error {}
/** Erro do banco vira mensagem para o admin. */
const must = <T,>(r: { data: T; error: { message: string } | null }): T => {
  if (r.error) throw new Fail(isSetupMissing(r.error.message) ? HINT : r.error.message);
  return r.data;
};
const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max) || null;
const int = (v: unknown, min: number, max: number) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < min || n > max) throw new Fail(`Use um número entre ${min} e ${max}.`);
  return n;
};
const level = (v: unknown) => (String(v) in LEVELS ? String(v) : null);

// ── Leitura ───────────────────────────────────────────────────────
export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return no("Acesso negado", 403);
  const sp = new URL(req.url).searchParams;
  const id = Number(sp.get("id"));
  try {
    switch (sp.get("view")) {
      case "curso": {
        const { data: course } = await db.from("courses").select("*").eq("id", id).maybeSingle();
        if (!course) return no("Curso não encontrado", 404);
        const [t, cats, ins, probe, log] = await Promise.all([
          treeOf(id),
          db.from("course_categories").select("name").eq("active", true).order("position"),
          db.from("course_instructors").select("id, name").order("name"),
          db.from("course_materials").select("id").limit(1),
          db.from("course_audit").select("action, detail, created_at").eq("course_id", id).order("created_at", { ascending: false }).limit(20),
        ]);
        const qs = t.quizzes.length ? must(await db.from("quiz_questions").select("*").in("quiz_id", t.quizzes.map((q) => q.id)).order("position").order("id")) : [];
        return NextResponse.json({
          course,
          modules: t.modules,
          materials: t.materials,
          quizzes: t.quizzes.map((q) => ({ ...q, questions: (qs as Row[]).filter((x) => x.quiz_id === q.id) })),
          categories: (cats.data || []).map((c) => c.name),
          instructors: ins.data || [],
          log: log.data || [],
          setupNeeded: !!probe.error,
        });
      }
      case "gestao": {
        const [cats, ins, tracks, items, courses, mods, less] = await Promise.all([
          db.from("course_categories").select("*").order("position").order("id"),
          db.from("course_instructors").select("*").order("name"),
          db.from("learning_tracks").select("*").order("position").order("id"),
          db.from("learning_track_items").select("*").order("position").order("id"),
          db.from("courses").select("id, title, category").order("title"),
          fetchAll((a, b) => db.from("course_modules").select("id, course_id, title").order("position").order("id").range(a, b)),
          fetchAll((a, b) => db.from("course_lessons").select("id, module_id, title").order("position").order("id").range(a, b)),
        ]);
        must(cats);
        return NextResponse.json({ categories: cats.data, instructors: ins.data, tracks: tracks.data, items: items.data, courses: courses.data, modules: mods, lessons: less });
      }
      case "relatorio": {
        if (id) return NextResponse.json(await studentsOf(id));
        const [courses, en, end, cert] = await Promise.all([
          db.from("courses").select("*").order("title"),
          fetchAll<{ course_id: number }>((a, b) => db.from("course_enrollments").select("course_id").order("course_id").order("user_id").range(a, b)),
          fetchAll<{ course_id: number }>((a, b) => db.from("course_completions").select("course_id").order("id").range(a, b)),
          fetchAll<{ course_id: number }>((a, b) => db.from("course_certificates").select("course_id").order("id").range(a, b)),
        ]);
        const n = (l: { course_id: number }[], c: number) => l.filter((x) => x.course_id === c).length;
        return NextResponse.json({
          courses: ((courses.data || []) as Row[]).map((c) => ({ id: c.id, title: c.title, status: c.status ?? (c.published === false ? "rascunho" : "publicado"), enrolled: n(en, c.id as number), completed: n(end, c.id as number), certificates: n(cert, c.id as number) })),
        });
      }
      case "correcoes": {
        const list = must(await db.from("quiz_attempts").select("*, course_quizzes(title, min_score, courses(title))").eq("status", "aguardando").order("created_at").limit(100)) as Row[];
        const who = await peopleOf(list.map((x) => x.user_id as string));
        return NextResponse.json({ attempts: list.map((x) => ({ ...x, student: who.get(x.user_id as string) })) });
      }
    }
    return no("Consulta inválida");
  } catch (e) {
    return fail(e);
  }
}

function fail(e: unknown) {
  if (e instanceof Fail) return no(e.message);
  console.error("escola admin:", e);
  return no("Não foi possível concluir. Tente de novo.", 500);
}

async function peopleOf(ids: string[]) {
  const uniq = [...new Set(ids)];
  const out = new Map<string, { name: string; email: string }>();
  for (let i = 0; i < uniq.length; i += 20)
    await Promise.all(
      uniq.slice(i, i + 20).map(async (id) => {
        const { data } = await db.auth.admin.getUserById(id);
        const email = data?.user?.email || "";
        out.set(id, { email, name: (data?.user?.user_metadata?.name as string) || email.split("@")[0] || "Aluno" });
      })
    );
  return out;
}

async function studentsOf(courseId: number) {
  const { data: course } = await db.from("courses").select("*").eq("id", courseId).maybeSingle();
  if (!course) throw new Fail("Curso não encontrado");
  const en = must(await db.from("course_enrollments").select("*").eq("course_id", courseId).order("last_access_at", { ascending: false }).limit(200)) as Row[];
  const ids = en.map((x) => x.user_id as string);
  const [t, who, ends] = await Promise.all([
    treeOf(courseId).then(visible),
    peopleOf(ids),
    db.from("course_completions").select("user_id, completed_at").eq("course_id", courseId).limit(1000),
  ]);
  const students = [];
  for (let i = 0; i < ids.length; i += 10)
    students.push(
      ...(await Promise.all(
        en.slice(i, i + 10).map(async (x) => ({
          ...who.get(x.user_id as string)!,
          pct: progressFor(course, t, await doneOf(x.user_id as string)).pct,
          enrolled_at: x.created_at,
          last_access_at: x.last_access_at,
          completed_at: (ends.data || []).find((e) => e.user_id === x.user_id)?.completed_at ?? null,
        }))
      ))
    );
  return { course: { id: courseId, title: course.title }, students };
}

// ── Escrita ───────────────────────────────────────────────────────
export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return no("Acesso negado", 403);
  const b = (await req.json().catch(() => ({}))) as Row & { action?: string };
  try {
    const res = await run(b, admin.id);
    if (res.ok) revalidatePath("/escola", "layout");
    return res;
  } catch (e) {
    return fail(e);
  }
}

const ok = (extra: object = {}) => NextResponse.json({ ok: true, ...extra });
const FILES = "cursos";
const removeFile = async (path?: unknown) => {
  if (path && !/^https?:\/\//i.test(String(path))) await db.storage.from(FILES).remove([String(path)]);
};
const need = async (table: string, id: unknown) => {
  const row = must(await db.from(table).select("*").eq("id", Number(id)).maybeSingle()) as Row | null;
  if (!row) throw new Fail("Item não encontrado");
  return row;
};

async function run(b: Row & { action?: string }, actor: string): Promise<Response> {
  const id = Number(b.id);
  switch (b.action) {
    case "curso-ficha": {
      const c = await need("courses", id);
      const title = text(b.title, 160);
      if (!title) return no("O curso precisa de um título.");
      const cert = b.certificate_enabled === true;
      const workload = int(b.workload_minutes, 1, 60000);
      const issuer = text(b.certificate_issuer, 120);
      if (cert && (!workload || !issuer)) return no("Para emitir certificado, preencha a carga horária e o responsável pela emissão.");
      const patch = {
        title,
        description: text(b.description, 600),
        presentation: text(b.presentation, 6000),
        objective: text(b.objective, 2000),
        target_audience: text(b.target_audience, 2000),
        prerequisites: text(b.prerequisites, 2000),
        skills: (Array.isArray(b.skills) ? b.skills : []).map((x) => String(x).trim().slice(0, 120)).filter(Boolean).slice(0, 20),
        level: level(b.level),
        workload_minutes: workload,
        instructor_id: Number(b.instructor_id) || null,
        sequential: b.sequential === true,
        certificate_enabled: cert,
        certificate_issuer: issuer,
      };
      must(await db.from("courses").update(patch).eq("id", id));
      const changed = Object.keys(patch).filter((k) => JSON.stringify(c[k] ?? null) !== JSON.stringify(patch[k as keyof typeof patch] ?? null));
      if (changed.length) await audit(actor, "Ficha do curso", id, { campos: changed });
      return ok();
    }
    case "curso-status": {
      const c = await need("courses", id);
      const status = String(b.status);
      if (!(status in STATUSES)) return no("Status inválido");
      if (status === "publicado") {
        const issues = await publishIssues(c, await treeOf(id));
        if (issues.length) return no("O curso ainda não pode ser publicado.", 409, { issues });
      }
      must(await db.from("courses").update({ status }).eq("id", id));
      await audit(actor, `Status: ${STATUSES[status as keyof typeof STATUSES]}`, id);
      if (status === "publicado" && b.notify === true && c.audience !== "alunos")
        await db.from("columnist_messages").insert({ user_id: null, kind: "comunicado", title: `Novo curso: ${c.title}`, body: "Já está disponível na aba Cursos do seu painel.", created_by: actor });
      return ok();
    }
    case "curso-revisar":
      return ok({ issues: await publishIssues(await need("courses", id), await treeOf(id)) });

    case "modulo-ficha": {
      const m = await need("course_modules", id);
      const title = text(b.title, 160);
      if (!title) return no("Dê um nome ao módulo.");
      must(await db.from("course_modules").update({ title, description: text(b.description, 2000), objective: text(b.objective, 2000), published: b.published !== false }).eq("id", id));
      await audit(actor, "Módulo editado", m.course_id as number, { modulo: title });
      return ok();
    }
    case "aula-ficha": {
      const l = await need("course_lessons", id);
      const title = text(b.title, 160);
      if (!title) return no("Dê um nome à aula.");
      must(
        await db.from("course_lessons").update({
          title,
          description: text(b.description, 2000),
          objective: text(b.objective, 2000),
          body: text(b.body, 60000),
          summary: text(b.summary, 4000),
          duration_minutes: int(b.duration_minutes, 1, 1440),
          required: b.required !== false,
          published: b.published !== false,
        }).eq("id", id)
      );
      await audit(actor, "Aula editada", l.course_id as number, { aula: title });
      return ok();
    }
    case "aula-texto": {
      const m = await need("course_modules", b.module_id);
      const last = must(await db.from("course_lessons").select("position").eq("module_id", m.id).order("position", { ascending: false }).limit(1)) as { position: number }[];
      const lesson = must(await db.from("course_lessons").insert({ course_id: m.course_id, module_id: m.id, title: text(b.title, 160) || "Aula em texto", kind: "texto", position: (last[0]?.position ?? -1) + 1 }).select("*").single());
      return ok({ lesson });
    }
    // ordem nova de módulos do curso, ou de aulas (que podem mudar de módulo)
    case "ordenar": {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number);
      const course = Number(b.course_id);
      const lessons = b.module_id !== undefined;
      const table = lessons ? "course_lessons" : "course_modules";
      if (!ids.length || new Set(ids).size !== ids.length) return no("Ordem inválida");
      const own = must(await db.from(table).select("id").eq("course_id", course).in("id", ids)) as { id: number }[];
      if (own.length !== ids.length) return no("Este item não é deste curso.");
      if (lessons && (await need("course_modules", b.module_id)).course_id !== course) return no("Este módulo não é deste curso.");
      for (let i = 0; i < ids.length; i++) must(await db.from(table).update({ position: i, ...(lessons ? { module_id: Number(b.module_id) } : {}) }).eq("id", ids[i]));
      return ok();
    }

    case "material-novo": {
      const title = text(b.title, 160);
      const path = text(b.file_path, 1000);
      const lesson = Number(b.lesson_id) || null;
      const parent = await need(lesson ? "course_lessons" : "course_modules", lesson ?? b.module_id);
      if (!title || !path) return no("Falta o arquivo ou o link do material.");
      const row = must(
        await db.from("course_materials").insert({
          course_id: parent.course_id,
          lesson_id: lesson,
          module_id: lesson ? null : parent.id,
          title,
          kind: /^https?:\/\//i.test(path) ? "link" : "arquivo",
          file_path: path,
          file_size: Number(b.file_size) || null,
        }).select("*").single()
      );
      await audit(actor, "Material adicionado", parent.course_id as number, { material: title });
      return ok({ material: row });
    }
    case "material-excluir": {
      const m = await need("course_materials", id);
      must(await db.from("course_materials").delete().eq("id", id));
      await removeFile(m.file_path);
      await audit(actor, "Material excluído", m.course_id as number, { material: m.title });
      return ok();
    }

    case "avaliacao-salvar": {
      const title = text(b.title, 160);
      if (!title) return no("Dê um nome à avaliação.");
      const course = await need("courses", b.course_id);
      const moduleId = Number(b.module_id) || null;
      if (moduleId && (await need("course_modules", moduleId)).course_id !== course.id) return no("Este módulo não é deste curso.");
      const questions = (Array.isArray(b.questions) ? (b.questions as Row[]) : []).map((q, i) => {
        const kind = ["multipla", "vf", "discursiva"].includes(String(q.kind)) ? String(q.kind) : "multipla";
        const prompt = text(q.prompt, 2000);
        const options = kind === "multipla" ? (Array.isArray(q.options) ? q.options : []).map((o) => String(o).trim().slice(0, 500)) : [];
        const correct = kind === "discursiva" ? null : Number(q.correct);
        if (!prompt) throw new Fail(`A pergunta ${i + 1} está sem enunciado.`);
        if (kind === "multipla" && (options.length < 2 || options.some((o) => !o))) throw new Fail(`A pergunta ${i + 1} precisa de pelo menos 2 respostas preenchidas.`);
        if (kind !== "discursiva" && (q.correct == null || !Number.isInteger(correct) || correct! < 0 || correct! >= (kind === "vf" ? 2 : options.length)))
          throw new Fail(`Marque a resposta certa da pergunta ${i + 1}.`);
        return { kind, prompt, options, correct, feedback: text(q.feedback, 2000), position: i };
      });
      const quiz = { course_id: course.id, module_id: moduleId, title, min_score: int(b.min_score, 0, 100) ?? 70, max_attempts: int(b.max_attempts, 1, 100), required: b.required !== false, published: b.published !== false };
      const saved = id
        ? (must(await db.from("course_quizzes").update(quiz).eq("id", id).eq("course_id", course.id).select("id").single()) as { id: number })
        : (must(await db.from("course_quizzes").insert(quiz).select("id").single()) as { id: number });
      // troca as perguntas: grava as novas antes de tirar as antigas
      const old = must(await db.from("quiz_questions").select("id").eq("quiz_id", saved.id)) as { id: number }[];
      if (questions.length) must(await db.from("quiz_questions").insert(questions.map((q) => ({ ...q, quiz_id: saved.id }))));
      if (old.length) must(await db.from("quiz_questions").delete().in("id", old.map((q) => q.id)));
      await audit(actor, id ? "Avaliação editada" : "Avaliação criada", course.id as number, { avaliacao: title });
      return ok({ id: saved.id });
    }
    case "avaliacao-excluir": {
      const q = await need("course_quizzes", id);
      const { count } = await db.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("quiz_id", id);
      if (count) {
        // já tem notas: sai do ar, mas o histórico dos alunos fica
        must(await db.from("course_quizzes").update({ published: false }).eq("id", id));
        await audit(actor, "Avaliação retirada do ar", q.course_id as number, { avaliacao: q.title });
        return ok({ kept: true });
      }
      must(await db.from("course_quizzes").delete().eq("id", id));
      await audit(actor, "Avaliação excluída", q.course_id as number, { avaliacao: q.title });
      return ok();
    }
    case "corrigir": {
      const a = await need("quiz_attempts", id);
      if (a.status !== "aguardando") return no("Esta entrega já foi corrigida.");
      const rights = Array.isArray(b.rights) ? b.rights : [];
      const answers = (a.answers as AnswerRecord[]).map((x, i) => (x.right === null ? { ...x, right: rights[i] === true } : x));
      const quiz = await need("course_quizzes", a.quiz_id);
      const score = Math.round((answers.filter((x) => x.right).length / answers.length) * 100);
      const passed = score >= (quiz.min_score as number);
      must(await db.from("quiz_attempts").update({ answers, score, passed, status: "corrigida", feedback: text(b.feedback, 4000) }).eq("id", id).eq("status", "aguardando"));
      if (passed) await refreshCompletion(a.user_id as string, await need("courses", quiz.course_id));
      await audit(actor, "Avaliação corrigida", quiz.course_id as number, { avaliacao: quiz.title, nota: score });
      return ok({ score, passed });
    }

    case "categoria-salvar": {
      const name = text(b.name, 80);
      if (!name) return no("Dê um nome à categoria.");
      const row = { name, description: text(b.description, 600), image_url: text(b.image_url, 1000), active: b.active !== false };
      if (id) must(await db.from("course_categories").update(row).eq("id", id));
      else {
        const n = must(await db.from("course_categories").select("id")) as unknown[];
        must(await db.from("course_categories").insert({ ...row, position: n.length }));
      }
      return ok();
    }
    case "categorias-ordenar": {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number);
      for (let i = 0; i < ids.length; i++) must(await db.from("course_categories").update({ position: i }).eq("id", ids[i]));
      return ok();
    }
    case "instrutor-salvar": {
      const name = text(b.name, 120);
      if (!name) return no("Dê o nome do instrutor.");
      const row = { name, role: text(b.role, 160), bio: text(b.bio, 2000), photo_url: text(b.photo_url, 1000) };
      must(id ? await db.from("course_instructors").update(row).eq("id", id) : await db.from("course_instructors").insert(row));
      return ok();
    }
    case "instrutor-excluir":
      must(await db.from("course_instructors").delete().eq("id", id)); // os cursos ficam sem instrutor
      return ok();

    case "trilha-salvar": {
      const title = text(b.title, 160);
      if (!title) return no("Dê um nome à trilha.");
      const items = (Array.isArray(b.items) ? (b.items as Row[]) : []).map((x, i) => {
        const ref = { course_id: Number(x.course_id) || null, module_id: Number(x.module_id) || null, lesson_id: Number(x.lesson_id) || null };
        if (Object.values(ref).filter(Boolean).length !== 1) throw new Fail("Há um item inválido na trilha.");
        return { ...ref, position: i };
      });
      if (b.published === true && !items.length) return no("Adicione conteúdo antes de publicar a trilha.");
      const row = { title, description: text(b.description, 1000), goal: text(b.goal, 300), level: level(b.level), published: b.published === true };
      const t = must(id ? await db.from("learning_tracks").update(row).eq("id", id).select("id").single() : await db.from("learning_tracks").insert(row).select("id").single()) as { id: number };
      const old = must(await db.from("learning_track_items").select("id").eq("track_id", t.id)) as { id: number }[];
      if (items.length) must(await db.from("learning_track_items").insert(items.map((x) => ({ ...x, track_id: t.id }))));
      if (old.length) must(await db.from("learning_track_items").delete().in("id", old.map((x) => x.id)));
      await audit(actor, "Trilha salva", null, { trilha: title });
      return ok({ id: t.id });
    }
    case "trilha-excluir":
      must(await db.from("learning_tracks").delete().eq("id", id));
      return ok();
  }
  return no("Ação inválida");
}
