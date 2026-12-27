import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { publishIssues, treeOf } from "@/lib/lms";
import { requireAdmin, isSetupMissing, SETUP_HINT } from "@/lib/adminServer";

export const runtime = "nodejs";

const FILES = "cursos"; // privado: PDFs e vídeos
const COVERS = "cursos-capas"; // público: capas

/** Módulos do curso com as aulas de cada um, já em ordem. */
async function outline(courseId: number) {
  const [m, l] = await Promise.all([
    supabaseAdmin.from("course_modules").select("*").eq("course_id", courseId).order("position").order("id"),
    supabaseAdmin.from("course_lessons").select("*").eq("course_id", courseId).order("position").order("id"),
  ]);
  if (m.error || l.error) return { modules: [], missing: true };
  const lessons = (l.data || []) as Record<string, unknown>[];
  const modules = ((m.data || []) as Record<string, unknown>[]).map((mod) => ({
    ...mod,
    lessons: lessons.filter((x) => x.module_id === mod.id),
  }));
  return { modules, missing: false };
}

// Lista os cursos (painel central). Com ?id=, devolve o curso com módulos e aulas.
export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (id) {
    const { data: course } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
    if (!course) return NextResponse.json({ error: "Curso não encontrado" }, { status: 404 });
    const o = await outline(id);
    return NextResponse.json({ course, modules: o.modules, setupNeeded: o.missing });
  }
  const { data, error } = await supabaseAdmin.from("courses").select("*").order("created_at", { ascending: false });
  const covers = await supabaseAdmin.storage.getBucket(COVERS);
  const hasCoverCol = !data?.length || "cover_url" in (data[0] as Record<string, unknown>);
  const counts = await lessonCounts();
  return NextResponse.json({
    courses: (data || []).map((c: Record<string, unknown>) => ({ ...c, lessons_count: counts?.get(c.id as number) ?? 0 })),
    setupNeeded: isSetupMissing(error?.message) || !!covers.error || !hasCoverCol,
    modulesReady: counts !== null,
  });
}

/** Aulas por curso (null = tabelas de módulos/aulas ainda não criadas). */
async function lessonCounts(): Promise<Map<number, number> | null> {
  const { data, error } = await supabaseAdmin.from("course_lessons").select("course_id");
  if (error) return null;
  const m = new Map<number, number>();
  for (const r of (data || []) as { course_id: number }[]) m.set(r.course_id, (m.get(r.course_id) || 0) + 1);
  return m;
}

/** Remove do bucket privado os arquivos enviados (links externos ficam de fora). */
async function removeFiles(paths: (string | null | undefined)[]) {
  const own = paths.filter((p): p is string => !!p && !/^https?:\/\//i.test(p));
  if (own.length) await supabaseAdmin.storage.from(FILES).remove(own);
}

/** Arquivos dos materiais (as linhas saem junto, por cascade). */
async function removeMaterials(col: "course_id" | "module_id" | "lesson_id", ids: number[]) {
  if (!ids.length) return;
  const { data } = await supabaseAdmin.from("course_materials").select("file_path").in(col, ids);
  await removeFiles(((data || []) as { file_path: string }[]).map((x) => x.file_path));
}

/** Troca de lugar com o vizinho (dir -1 = sobe, 1 = desce) dentro do mesmo grupo. */
async function move(table: "course_modules" | "course_lessons", id: number, dir: number, groupCol: "course_id" | "module_id") {
  const { data: row } = await supabaseAdmin.from(table).select("*").eq("id", id).maybeSingle();
  if (!row) return "Item não encontrado";
  const { data: list } = await supabaseAdmin.from(table).select("id, position").eq(groupCol, row[groupCol]).order("position").order("id");
  const items = (list || []) as { id: number; position: number }[];
  const i = items.findIndex((x) => x.id === id);
  const j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= items.length) return null; // já está na ponta
  [items[i], items[j]] = [items[j], items[i]];
  // renumera o grupo todo (0, 1, 2…) para não sobrar posição repetida
  for (let k = 0; k < items.length; k++) await supabaseAdmin.from(table).update({ position: k }).eq("id", items[k].id);
  return null;
}

async function nextPosition(table: "course_modules" | "course_lessons", col: "course_id" | "module_id", val: number) {
  const { data } = await supabaseAdmin.from(table).select("position").eq(col, val).order("position", { ascending: false }).limit(1);
  const top = (data?.[0] as { position?: number } | undefined)?.position;
  return typeof top === "number" ? top + 1 : 0;
}

async function notifyAll(adminId: string, title: string, body: string) {
  await supabaseAdmin.from("columnist_messages").insert({ user_id: null, kind: "comunicado", title, body, created_by: adminId });
}

type Body =
  | { action: "upload-url"; filename?: string; target?: "file" | "cover" }
  | {
      action: "create";
      title?: string;
      description?: string;
      kind?: "pdf" | "video" | "youtube";
      file_path?: string; // caminho no bucket OU link externo (https://…)
      file_size?: number;
      youtube_id?: string;
      cover_url?: string;
    }
  | { action: "update"; id?: number; cover_url?: string | null; title?: string; description?: string }
  // curso completo (módulos e aulas)
  | { action: "create-draft"; title?: string; description?: string; cover_url?: string }
  | {
      action: "sale";
      id?: number;
      audience?: string;
      category?: string | null;
      in_plan?: boolean;
      is_free?: boolean;
      price_cents?: number | null;
    }
  | { action: "publish"; id?: number; published?: boolean; notify?: boolean }
  | { action: "module-create"; course_id?: number; title?: string }
  | { action: "module-update"; id?: number; title?: string }
  | { action: "module-delete"; id?: number }
  | { action: "module-move"; id?: number; dir?: number }
  | {
      action: "lesson-create";
      module_id?: number;
      title?: string;
      kind?: "pdf" | "video" | "youtube" | "audio";
      file_path?: string;
      file_size?: number;
      youtube_id?: string;
    }
  | { action: "lesson-update"; id?: number; title?: string; description?: string }
  | { action: "lesson-delete"; id?: number }
  | { action: "lesson-move"; id?: number; dir?: number };

const fail = (msg?: string, status = 500) =>
  NextResponse.json({ error: isSetupMissing(msg) ? SETUP_HINT_CURSOS : msg || "Erro" }, { status });
const SETUP_HINT_CURSOS =
  "Falta um passo no Supabase: rode o script supabase/migrations/0037_cursos_modulos_aulas.sql no SQL Editor.";

const clean = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]+/g, "-")
    .slice(-80);

/** Caminho da capa a partir da URL pública (para apagar o arquivo antigo). */
const coverPath = (url?: string | null) => (url ? url.split(`/${COVERS}/`)[1]?.split("?")[0] ?? null : null);

/** Mudou algo num curso: a página da Escola de Negócios atualiza na hora. */
async function refreshing(r: Promise<Response>) {
  const res = await r;
  if (res.ok) revalidatePath("/escola", "layout");
  return res;
}
export const POST = (req: Request) => refreshing(post(req));
export const DELETE = (req: Request) => refreshing(remove(req));

async function post(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as Body;

  // 1) link de envio direto do navegador para o Supabase (arquivo do curso ou capa)
  if (b.action === "upload-url") {
    const bucket = b.target === "cover" ? COVERS : FILES;
    const path = `${Date.now()}-${clean(b.filename || "arquivo")}`;
    const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data)
      return NextResponse.json({ error: isSetupMissing(error?.message) ? SETUP_HINT : error?.message }, { status: 500 });
    const publicUrl = bucket === COVERS ? supabaseAdmin.storage.from(COVERS).getPublicUrl(data.path).data.publicUrl : null;
    return NextResponse.json({ bucket, path: data.path, token: data.token, publicUrl });
  }

  // 2) publica o curso e avisa todos os colunistas
  if (b.action === "create") {
    const title = (b.title || "").trim().slice(0, 160);
    if (!title) return NextResponse.json({ error: "Dê um título ao curso." }, { status: 400 });
    if (!(b.description || "").trim()) return NextResponse.json({ error: "Escreva uma descrição para o curso." }, { status: 400 });
    const kind = b.kind === "video" || b.kind === "youtube" ? b.kind : "pdf";
    if (kind === "youtube" ? !b.youtube_id : !b.file_path)
      return NextResponse.json({ error: "Falta o arquivo ou o link do curso." }, { status: 400 });

    const row: Record<string, unknown> = {
      title,
      description: (b.description || "").trim().slice(0, 600) || null,
      kind,
      file_path: kind === "youtube" ? null : b.file_path,
      file_size: kind === "youtube" ? null : Number(b.file_size) || null,
      youtube_id: kind === "youtube" ? b.youtube_id : null,
      created_by: admin.id,
    };
    if (b.cover_url) row.cover_url = b.cover_url;

    const { error } = await supabaseAdmin.from("courses").insert(row);
    if (error) return NextResponse.json({ error: isSetupMissing(error.message) ? SETUP_HINT : error.message }, { status: 500 });

    await supabaseAdmin.from("columnist_messages").insert({
      user_id: null,
      kind: "comunicado",
      title: `Novo curso: ${title}`,
      body: "Já está disponível na aba Cursos do seu painel.",
      created_by: admin.id,
    });
    return NextResponse.json({ ok: true });
  }

  // 3) troca a capa (ou título/descrição) de um curso publicado
  if (b.action === "update") {
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Curso inválido" }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (b.cover_url !== undefined) {
      const { data: old } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
      const oldPath = coverPath((old as { cover_url?: string } | null)?.cover_url);
      if (oldPath) await supabaseAdmin.storage.from(COVERS).remove([oldPath]);
      patch.cover_url = b.cover_url || null;
    }
    if (b.title !== undefined) patch.title = b.title.trim().slice(0, 160);
    if (b.description !== undefined) patch.description = b.description.trim().slice(0, 600) || null;
    const { error } = await supabaseAdmin.from("courses").update(patch).eq("id", id);
    if (error) return NextResponse.json({ error: isSetupMissing(error.message) ? SETUP_HINT : error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // ── Curso completo ──────────────────────────────────────────────
  // 4) cria o curso como rascunho (o admin monta módulos/aulas e publica depois)
  if (b.action === "create-draft") {
    const title = (b.title || "").trim().slice(0, 160);
    if (!title) return fail("Dê um título ao curso.", 400);
    const row: Record<string, unknown> = {
      title,
      description: (b.description || "").trim().slice(0, 600) || null,
      kind: "video",
      published: false,
      created_by: admin.id,
    };
    if (b.cover_url) row.cover_url = b.cover_url;
    const { data, error } = await supabaseAdmin.from("courses").insert(row).select("id").single();
    if (error) return fail(error.message);
    // já cria o primeiro módulo para começar a subir as aulas
    await supabaseAdmin.from("course_modules").insert({ course_id: data.id, title: "Módulo 1", position: 0 });
    return NextResponse.json({ ok: true, id: data.id });
  }

  // Escola de Negócios: para quem é o curso, tema, plano e preço avulso
  if (b.action === "sale") {
    const id = Number(b.id);
    const audience = ["colunistas", "alunos", "todos"].includes(b.audience || "") ? b.audience! : null;
    if (!id || !audience) return fail("Escolha para quem é o curso.", 400);
    const price = b.price_cents == null ? null : Math.round(Number(b.price_cents));
    if (price !== null && (!Number.isFinite(price) || price < 100)) return fail("O preço avulso precisa ser de pelo menos R$ 1,00.", 400);
    if (audience !== "colunistas" && b.in_plan === false && price === null && b.is_free !== true)
      return fail("Coloque um preço avulso, inclua no plano ou marque como gratuito.", 400);
    const { data: c } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
    if (!c) return fail("Curso não encontrado", 404);
    const patch: Record<string, unknown> = {
      audience,
      category: (b.category || "").trim().slice(0, 60) || null,
      in_plan: b.in_plan !== false,
      price_cents: price,
    };
    if (b.is_free !== undefined && "is_free" in c) patch.is_free = b.is_free === true;
    // endereço público: criado uma vez e nunca muda (links e Google continuam valendo)
    if (audience !== "colunistas" && !c.slug) {
      const base = clean(c.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "curso";
      const { data: same } = await supabaseAdmin.from("courses").select("id").eq("slug", base).maybeSingle();
      patch.slug = same ? `${base}-${id}` : base;
    }
    const { error } = await supabaseAdmin.from("courses").update(patch).eq("id", id);
    if (error)
      return isSetupMissing(error.message) ? fail("Rode supabase/migrations/0038_cursos_alunos.sql no Supabase.") : fail(error.message);
    return NextResponse.json({ ok: true });
  }

  // 5) publica (aparece para os colunistas) ou volta a rascunho
  if (b.action === "publish") {
    const id = Number(b.id);
    if (!id) return fail("Curso inválido", 400);
    const published = b.published !== false;
    if (published) {
      const { count } = await supabaseAdmin.from("course_lessons").select("id", { count: "exact", head: true }).eq("course_id", id);
      const { data: own } = await supabaseAdmin.from("courses").select("file_path, youtube_id").eq("id", id).maybeSingle();
      if (!count && !own?.file_path && !own?.youtube_id) return fail("Adicione pelo menos uma aula antes de publicar.", 400);
    }
    if (published) {
      const { data: row } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
      const issues = row ? await publishIssues(row, await treeOf(id)) : ["Curso não encontrado"];
      if (issues.length) return NextResponse.json({ error: issues[0], issues }, { status: 409 });
    }
    const { data: c, error } = await supabaseAdmin.from("courses").update({ published }).eq("id", id).select("*").single();
    if (error) return fail(error.message);
    // curso só de alunos não aparece para o colunista: não avisa
    if (published && b.notify && c.audience !== "alunos") await notifyAll(admin.id, `Novo curso: ${c.title}`, "Já está disponível na aba Cursos do seu painel.");
    return NextResponse.json({ ok: true });
  }

  // 6) módulos
  if (b.action === "module-create") {
    const courseId = Number(b.course_id);
    const title = (b.title || "").trim().slice(0, 160);
    if (!courseId || !title) return fail("Dê um nome ao módulo.", 400);
    const position = await nextPosition("course_modules", "course_id", courseId);
    const { data, error } = await supabaseAdmin.from("course_modules").insert({ course_id: courseId, title, position }).select("*").single();
    if (error) return fail(error.message);
    return NextResponse.json({ ok: true, module: { ...data, lessons: [] } });
  }
  if (b.action === "module-update") {
    const title = (b.title || "").trim().slice(0, 160);
    if (!Number(b.id) || !title) return fail("Dê um nome ao módulo.", 400);
    const { error } = await supabaseAdmin.from("course_modules").update({ title }).eq("id", Number(b.id));
    return error ? fail(error.message) : NextResponse.json({ ok: true });
  }
  if (b.action === "module-delete") {
    const id = Number(b.id);
    if (!id) return fail("Módulo inválido", 400);
    const { data: ls } = await supabaseAdmin.from("course_lessons").select("id, file_path").eq("module_id", id);
    await removeMaterials("module_id", [id]);
    await removeMaterials("lesson_id", (ls || []).map((x) => x.id as number));
    await removeFiles(((ls || []) as { file_path: string | null }[]).map((x) => x.file_path));
    const { error } = await supabaseAdmin.from("course_modules").delete().eq("id", id); // aulas saem junto (cascade)
    return error ? fail(error.message) : NextResponse.json({ ok: true });
  }
  if (b.action === "module-move") {
    const err = await move("course_modules", Number(b.id), Number(b.dir), "course_id");
    return err ? fail(err, 400) : NextResponse.json({ ok: true });
  }

  // 7) aulas
  if (b.action === "lesson-create") {
    const moduleId = Number(b.module_id);
    const { data: mod } = await supabaseAdmin.from("course_modules").select("course_id").eq("id", moduleId).maybeSingle();
    if (!mod) return fail("Módulo não encontrado", 400);
    const kind = b.kind === "pdf" || b.kind === "youtube" || b.kind === "audio" ? b.kind : "video";
    if (kind === "youtube" ? !b.youtube_id : !b.file_path) return fail("Falta o arquivo ou o link da aula.", 400);
    const position = await nextPosition("course_lessons", "module_id", moduleId);
    const { data, error } = await supabaseAdmin
      .from("course_lessons")
      .insert({
        course_id: mod.course_id,
        module_id: moduleId,
        title: (b.title || "").trim().slice(0, 160) || "Aula",
        kind,
        file_path: kind === "youtube" ? null : b.file_path,
        file_size: kind === "youtube" ? null : Number(b.file_size) || null,
        youtube_id: kind === "youtube" ? b.youtube_id : null,
        position,
      })
      .select("*")
      .single();
    if (error) return fail(error.message);
    return NextResponse.json({ ok: true, lesson: data });
  }
  if (b.action === "lesson-update") {
    const id = Number(b.id);
    if (!id) return fail("Aula inválida", 400);
    const patch: Record<string, unknown> = {};
    if (b.title !== undefined) patch.title = b.title.trim().slice(0, 160) || "Aula";
    if (b.description !== undefined) patch.description = b.description.trim().slice(0, 600) || null;
    const { error } = await supabaseAdmin.from("course_lessons").update(patch).eq("id", id);
    return error ? fail(error.message) : NextResponse.json({ ok: true });
  }
  if (b.action === "lesson-delete") {
    const id = Number(b.id);
    const { data: l } = await supabaseAdmin.from("course_lessons").select("file_path").eq("id", id).maybeSingle();
    await removeMaterials("lesson_id", [id]);
    await removeFiles([(l as { file_path?: string | null } | null)?.file_path]);
    const { error } = await supabaseAdmin.from("course_lessons").delete().eq("id", id);
    return error ? fail(error.message) : NextResponse.json({ ok: true });
  }
  if (b.action === "lesson-move") {
    const err = await move("course_lessons", Number(b.id), Number(b.dir), "module_id");
    return err ? fail(err, 400) : NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
}

// Remove o curso, o arquivo e a capa.
async function remove(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Curso inválido" }, { status: 400 });
  const { data } = await supabaseAdmin.from("courses").select("*").eq("id", id).maybeSingle();
  const row = data as { file_path?: string | null; cover_url?: string | null } | null;
  if (row?.file_path && !/^https?:\/\//i.test(row.file_path)) await supabaseAdmin.storage.from(FILES).remove([row.file_path]);
  const { data: ls } = await supabaseAdmin.from("course_lessons").select("file_path").eq("course_id", id);
  await removeMaterials("course_id", [id]);
  if (ls) await removeFiles((ls as { file_path: string | null }[]).map((x) => x.file_path));
  const cp = coverPath(row?.cover_url);
  if (cp) await supabaseAdmin.storage.from(COVERS).remove([cp]);
  const { error } = await supabaseAdmin.from("courses").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
