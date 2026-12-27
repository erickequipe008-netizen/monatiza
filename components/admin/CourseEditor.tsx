"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDown, ArrowLeft, ArrowUp, AudioLines, Eye, FileText, GripVertical, Link2, Loader2, MonitorPlay, Pencil, PlayCircle, Plus, Text, Trash2, Upload } from "lucide-react";
import CourseSale from "@/components/admin/CourseSale";
import CourseSheet, { type CourseFull } from "@/components/admin/escola/CourseSheet";
import LessonPanel from "@/components/admin/escola/LessonPanel";
import Quizzes, { type QuizFull } from "@/components/admin/escola/QuizEditor";
import { adminApi, Btn, card, Err, escolaApi, quietBtn, Tabs, uploadFile } from "@/components/admin/escola/ui";
import { formatSize, lessonKindOf, titleFromFile } from "@/lib/coursesClient";
import { STATUSES, type Lesson, type Material, type Module, type Status } from "@/lib/lmsCore";
import { parseYouTubeId } from "@/lib/youtube";

type Data = {
  course: CourseFull;
  modules: Module[];
  materials: Material[];
  quizzes: QuizFull[];
  categories: string[];
  instructors: { id: number; name: string }[];
  log: { action: string; detail: Record<string, unknown> | null; created_at: string }[];
  setupNeeded: boolean;
};
/** Envio em andamento (um por arquivo). */
type Job = { key: string; moduleId: number; name: string; size: number; state: "fila" | "enviando" | "ok" | "erro"; msg?: string };
type Drag = { type: "modulo" | "aula"; id: number } | null;

const MAX_FILE = 50 * 1024 * 1024; // limite por arquivo do plano gratuito do Supabase
const ICONS: Record<string, typeof FileText> = { pdf: FileText, youtube: MonitorPlay, audio: AudioLines, texto: Text };
const KIND: Record<string, string> = { pdf: "PDF", youtube: "YouTube", audio: "Áudio", texto: "Texto", video: "Vídeo" };
const TONE: Record<Status, string> = { publicado: "bg-emerald-50 text-emerald-700", rascunho: "bg-amber-50 text-amber-700", revisao: "bg-sky-50 text-sky-700", arquivado: "bg-gray-100 text-gray-600" };
const TABS = [["conteudo", "Conteúdo"], ["ficha", "Ficha do curso"], ["acesso", "Acesso e venda"], ["avaliacoes", "Avaliações"], ["historico", "Histórico"]] as const;
const iconBtn = "rounded p-1 text-gray-400 hover:text-black disabled:opacity-25";

/** Editor do curso: Curso → Módulos → Aulas → Materiais, com avaliações e publicação. */
export default function CourseEditor({ courseId, onClose }: { courseId: number; onClose: () => void }) {
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("conteudo");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [newModule, setNewModule] = useState("");
  const [notify, setNotify] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [issues, setIssues] = useState<string[] | null>(null);
  const [link, setLink] = useState<{ moduleId: number; url: string; title: string } | null>(null);
  const [edit, setEdit] = useState<{ kind: "aula" | "modulo"; id: number } | null>(null);
  const [drag, setDrag] = useState<Drag>(null);
  const [over, setOver] = useState("");
  const inputs = useRef<Record<number, HTMLInputElement | null>>({});

  const load = useCallback(async () => {
    const { ok, json } = await adminApi<Data>(`/api/admin/escola?view=curso&id=${courseId}`);
    if (ok) setD(json);
    else setErr(json.error || "Não foi possível abrir o curso.");
  }, [courseId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  /** Executa uma ação e recarrega a árvore. */
  async function run(label: string, body: Record<string, unknown>, url = "/api/admin/cursos") {
    setErr("");
    setBusy(label);
    const { ok, json } = await adminApi(url, body);
    if (ok) await load();
    else {
      setErr(json.error || "Não foi possível salvar.");
      if (Array.isArray(json.issues)) setIssues(json.issues as string[]);
    }
    setBusy("");
    return ok;
  }
  const lms = (label: string, body: Record<string, unknown>) => run(label, body, "/api/admin/escola");

  if (!d)
    return (
      <div className="p-8 text-[13px] text-gray-500">{err ? <Err>{err}</Err> : <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Abrindo o curso</span>}</div>
    );

  const { course, modules } = d;
  const lessons = modules.flatMap((m) => m.lessons);
  const status: Status = course.status || (course.published === false ? "rascunho" : "publicado");
  // material único: o conteúdo é o próprio arquivo
  const single = !!(course.file_path || course.youtube_id) && !lessons.length;
  const sending = jobs.some((j) => j.state === "fila" || j.state === "enviando");
  const current = edit && (edit.kind === "aula" ? lessons.find((l) => l.id === edit.id) : modules.find((m) => m.id === edit.id));

  // ── ordem: arrastar e soltar, ou as setas ──
  const moveModule = (id: number, to: number) => {
    const ids = modules.map((m) => m.id).filter((x) => x !== id);
    ids.splice(to, 0, id);
    setD({ ...d, modules: ids.map((x) => modules.find((m) => m.id === x)!) });
    return lms("move", { action: "ordenar", course_id: courseId, ids });
  };
  const moveLesson = (id: number, moduleId: number, to: number) => {
    const l = lessons.find((x) => x.id === id)!;
    const next = modules.map((m) => ({ ...m, lessons: m.lessons.filter((x) => x.id !== id) }));
    const list = next.find((m) => m.id === moduleId)!.lessons;
    list.splice(to, 0, { ...l, module_id: moduleId });
    setD({ ...d, modules: next });
    return lms("move", { action: "ordenar", course_id: courseId, module_id: moduleId, ids: list.map((x) => x.id) });
  };
  const drop = (moduleId: number, index: number) => {
    setOver("");
    if (!drag) return;
    if (drag.type === "modulo") {
      const to = modules.findIndex((m) => m.id === moduleId);
      if (drag.id !== moduleId) moveModule(drag.id, to);
    } else {
      const list = modules.find((m) => m.id === moduleId)!.lessons;
      const from = list.findIndex((l) => l.id === drag.id);
      moveLesson(drag.id, moduleId, from >= 0 && from < index ? index - 1 : index);
    }
    setDrag(null);
  };
  const zone = (key: string, moduleId: number, index: number, type: "modulo" | "aula") => ({
    onDragOver: (e: React.DragEvent) => {
      if (drag?.type !== type) return;
      e.preventDefault();
      e.stopPropagation();
      setOver(key);
    },
    onDrop: (e: React.DragEvent) => {
      if (drag?.type !== type) return;
      e.preventDefault();
      e.stopPropagation();
      drop(moduleId, index);
    },
  });
  const grip = (type: "modulo" | "aula", id: number) => (
    <span
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(id));
        setDrag({ type, id });
      }}
      onDragEnd={() => { setDrag(null); setOver(""); }}
      title="Arraste para mudar a ordem"
      className="cursor-grab text-gray-300 hover:text-gray-600 active:cursor-grabbing"
    >
      <GripVertical size={16} />
    </span>
  );

  /** Vários arquivos de uma vez: cada um vira uma aula, na ordem do nome. */
  async function addFiles(moduleId: number, list: FileList | null) {
    if (!list?.length) return;
    setErr("");
    const patch = (key: string, p: Partial<Job>) => setJobs((js) => js.map((j) => (j.key === key ? { ...j, ...p } : j)));
    const files = Array.from(list).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true }));
    const batch: Job[] = files.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, moduleId, name: f.name, size: f.size, state: "fila" }));
    setJobs((js) => [...js.filter((j) => j.state !== "ok"), ...batch]);
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const key = batch[i].key;
      const kind = lessonKindOf(f);
      if (!kind || f.size > MAX_FILE) {
        patch(key, { state: "erro", msg: kind ? "Acima de 50 MB" : "Formato não aceito" });
        continue;
      }
      patch(key, { state: "enviando" });
      try {
        const up = await uploadFile(f, "file");
        const { ok, json } = await adminApi("/api/admin/cursos", { action: "lesson-create", module_id: moduleId, title: titleFromFile(f.name), kind, file_path: up.path, file_size: f.size });
        if (!ok) throw new Error(json.error || "Não foi possível salvar a aula.");
        patch(key, { state: "ok" });
        await load();
      } catch (e) {
        patch(key, { state: "erro", msg: e instanceof Error ? e.message : "Falha no envio" });
      }
    }
    const input = inputs.current[moduleId];
    if (input) input.value = "";
  }

  async function addLink() {
    if (!link) return;
    const url = link.url.trim();
    const yt = parseYouTubeId(url);
    if (!yt && !/^https?:\/\//i.test(url)) return setErr("O link precisa começar com https://");
    const kind = yt ? "youtube" : /\.pdf(\?|#|$)/i.test(url) ? "pdf" : /\.(mp3|m4a|ogg|wav)(\?|#|$)/i.test(url) ? "audio" : "video";
    if (await run("link", { action: "lesson-create", module_id: link.moduleId, title: link.title.trim() || (yt ? "Videoaula" : "Aula"), kind, ...(yt ? { youtube_id: yt } : { file_path: url }) })) setLink(null);
  }

  async function setStatus(s: Status) {
    setIssues(null);
    await lms("status", { action: "curso-status", id: courseId, status: s, notify: notify && course.audience !== "alunos" });
  }

  return (
    <div className="max-w-3xl space-y-4 p-6 md:p-8">
      <button onClick={onClose} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gray-500 hover:text-black"><ArrowLeft size={15} /> Todos os cursos</button>
      {d.setupNeeded && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">Rode <code>supabase/migrations/0039_arvore_educacional.sql</code> no Supabase.</div>}

      <div className={`${card} flex flex-wrap items-center gap-4`}>
        {course.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.cover_url} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        )}
        <div className="min-w-0 flex-1 basis-[200px]">
          <p className="truncate text-[17px] font-bold text-black">{course.title}</p>
          <p className="mt-1 flex items-center gap-2 text-[12px] text-gray-400">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE[status]}`}>{STATUSES[status]}</span>
            {!single && `${modules.length} ${modules.length === 1 ? "módulo" : "módulos"}, ${lessons.length} ${lessons.length === 1 ? "aula" : "aulas"}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={`/admin/cursos/previa/${courseId}`} target="_blank" className={quietBtn}><Eye size={14} /> Ver como aluno</a>
          <select aria-label="Mudar status" value={status} disabled={!!busy || sending} onChange={(e) => e.target.value !== "publicado" && setStatus(e.target.value as Status)} className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-[13px]">
            {(Object.keys(STATUSES) as Status[]).filter((s) => s !== "publicado" || status === "publicado").map((s) => <option key={s} value={s}>{STATUSES[s]}</option>)}
          </select>
          {status !== "publicado" && <Btn busy={busy === "status"} disabled={!!busy || sending} onClick={() => setStatus("publicado")}>Publicar</Btn>}
        </div>
        {status !== "publicado" && course.audience !== "alunos" && (
          <label className="flex w-full items-center gap-1.5 text-[12px] text-gray-500"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Avisar os colunistas ao publicar</label>
        )}
      </div>

      {err && <Err>
        {err}
        {issues && issues.length > 0 && <ul className="mt-1.5 list-disc space-y-0.5 pl-4">{issues.map((x) => <li key={x}>{x}</li>)}</ul>}
      </Err>}
      <Tabs items={TABS} value={tab} set={(t) => { setTab(t); setErr(""); }} />

      {tab === "ficha" && <CourseSheet course={course} instructors={d.instructors} save={(v) => lms("ficha", { action: "curso-ficha", id: courseId, ...v })} />}
      {tab === "acesso" && <CourseSale course={course} categories={d.categories} save={(v) => run("sale", { action: "sale", id: courseId, ...v })} />}
      {tab === "avaliacoes" && <Quizzes courseId={courseId} quizzes={d.quizzes} modules={modules} reload={load} />}
      {tab === "historico" && (
        <ul className={`${card} divide-y divide-gray-100 !py-1 text-[13px]`}>
          {d.log.map((x, i) => (
            <li key={i} className="flex justify-between gap-4 py-2.5">
              <span>{x.action}{x.detail && <span className="text-gray-400"> {Object.values(x.detail).filter((v) => typeof v !== "object").join(", ")}</span>}</span>
              <span className="shrink-0 text-gray-400">{new Date(x.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
            </li>
          ))}
          {!d.log.length && <li className="py-3 text-gray-400">Nenhuma alteração registrada.</li>}
        </ul>
      )}

      {tab === "conteudo" && (single ? (
        <p className={`${card} text-[13px] text-gray-500`}>Este curso é um material único. O conteúdo é o próprio arquivo.</p>
      ) : (
        <>
          {modules.map((m, mi) => (
            <section key={m.id} {...zone(`m${m.id}`, m.id, mi, "modulo")} className={`overflow-hidden rounded-2xl border bg-white ${over === `m${m.id}` ? "border-black" : "border-gray-100"} ${m.published === false ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/60 px-3 py-2.5">
                {grip("modulo", m.id)}
                <span className="shrink-0 text-[13px] font-bold text-gray-400">{mi + 1}</span>
                <button onClick={() => setEdit({ kind: "modulo", id: m.id })} className="min-w-0 flex-1 truncate text-left text-[14px] font-bold text-black hover:underline">{m.title}</button>
                <button aria-label="Subir módulo" disabled={!mi || !!busy} onClick={() => moveModule(m.id, mi - 1)} className={iconBtn}><ArrowUp size={15} /></button>
                <button aria-label="Descer módulo" disabled={mi === modules.length - 1 || !!busy} onClick={() => moveModule(m.id, mi + 1)} className={iconBtn}><ArrowDown size={15} /></button>
                <button aria-label={`Editar módulo ${m.title}`} onClick={() => setEdit({ kind: "modulo", id: m.id })} className={iconBtn}><Pencil size={14} /></button>
                <button aria-label="Excluir módulo" onClick={() => confirm(`Excluir o módulo "${m.title}"${m.lessons.length ? ` e as ${m.lessons.length} aulas dele` : ""}?`) && run("del", { action: "module-delete", id: m.id })} className="rounded p-1 text-gray-300 hover:text-red-600"><Trash2 size={15} /></button>
              </div>
              <ul>
                {m.lessons.map((l: Lesson, li) => {
                  const Icon = ICONS[l.kind] ?? PlayCircle;
                  const n = d.materials.filter((x) => x.lesson_id === l.id).length;
                  const key = `l${l.id}`;
                  return (
                    <li key={l.id} {...zone(key, m.id, li, "aula")} className={`flex items-center gap-2.5 border-t px-3 py-2 ${over === key ? "border-black" : "border-gray-50"} ${l.published === false ? "opacity-50" : ""}`}>
                      {grip("aula", l.id)}
                      <Icon size={16} className="shrink-0 text-gray-400" />
                      <button onClick={() => setEdit({ kind: "aula", id: l.id })} className="min-w-0 flex-1 text-left">
                        <span className="block truncate text-[14px] text-black hover:underline" data-aula>{l.title}</span>
                        <span className="text-[11.5px] text-gray-400">
                          {[KIND[l.kind] ?? "Vídeo", l.duration_minutes && `${l.duration_minutes} min`, formatSize(l.file_size), n && `${n} ${n === 1 ? "material" : "materiais"}`, l.required === false && "Opcional", l.published === false && "Oculta"].filter(Boolean).join(", ")}
                        </span>
                      </button>
                      <button aria-label="Subir aula" disabled={!li || !!busy} onClick={() => moveLesson(l.id, m.id, li - 1)} className={iconBtn}><ArrowUp size={14} /></button>
                      <button aria-label="Descer aula" disabled={li === m.lessons.length - 1 || !!busy} onClick={() => moveLesson(l.id, m.id, li + 1)} className={iconBtn}><ArrowDown size={14} /></button>
                      <button aria-label="Excluir aula" onClick={() => confirm(`Excluir a aula "${l.title}"?`) && run("del", { action: "lesson-delete", id: l.id })} className="rounded p-1 text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>
                    </li>
                  );
                })}
                {/* fim da lista: solta aqui para ir para o final (ou para um módulo vazio) */}
                {drag?.type === "aula" && <li {...zone(`f${m.id}`, m.id, m.lessons.length, "aula")} className={`h-9 border-t border-dashed ${over === `f${m.id}` ? "border-black bg-gray-50" : "border-gray-200"}`} />}
                {jobs.filter((j) => j.moduleId === m.id && j.state !== "ok").map((j) => (
                  <li key={j.key} className="flex items-center gap-2.5 border-t border-gray-50 px-3 py-2 text-[13px]">
                    {j.state === "erro" ? <AlertCircle size={16} className="text-red-500" /> : <Loader2 size={16} className={j.state === "enviando" ? "animate-spin text-gray-500" : "text-gray-200"} />}
                    <span className="min-w-0 flex-1 truncate text-gray-600">{j.name}</span>
                    <span className={`shrink-0 text-[12px] ${j.state === "erro" ? "text-red-600" : "text-gray-400"}`}>{j.state === "erro" ? j.msg : j.state === "fila" ? "Na fila" : "Enviando"}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-gray-100 px-3 py-2.5">
                {link?.moduleId === m.id ? (
                  <div className="space-y-2">
                    <input autoFocus aria-label="Link da aula" placeholder="https://" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:border-black" />
                    <input aria-label="Nome da aula do link" placeholder="Nome da aula" value={link.title} onChange={(e) => setLink({ ...link, title: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:border-black" />
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setLink(null)} className={quietBtn}>Cancelar</button>
                      <Btn busy={busy === "link"} onClick={addLink}>Adicionar aula</Btn>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => inputs.current[m.id]?.click()} className={quietBtn}><Upload size={13} /> Adicionar aulas</button>
                    <button onClick={() => setLink({ moduleId: m.id, url: "", title: "" })} className={quietBtn}><Link2 size={13} /> Colar link</button>
                    <button
                      disabled={!!busy}
                      onClick={async () => {
                        const { ok, json } = await escolaApi<{ lesson: { id: number } }>({ action: "aula-texto", module_id: m.id });
                        if (!ok) return setErr(json.error || "Não foi possível criar a aula.");
                        await load();
                        setEdit({ kind: "aula", id: json.lesson.id });
                      }}
                      className={quietBtn}
                    >
                      <Text size={13} /> Aula em texto
                    </button>
                    <input ref={(el) => { inputs.current[m.id] = el; }} type="file" multiple accept="application/pdf,video/*,audio/*" className="hidden" aria-label="Arquivos das aulas" onChange={(e) => addFiles(m.id, e.target.files)} />
                  </div>
                )}
              </div>
            </section>
          ))}
          <form
            className="flex items-center gap-2 rounded-2xl border border-dashed border-gray-200 bg-white p-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run("new", { action: "module-create", course_id: courseId, title: newModule.trim() || `Módulo ${modules.length + 1}` })) setNewModule("");
            }}
          >
            <input value={newModule} onChange={(e) => setNewModule(e.target.value)} placeholder={`Módulo ${modules.length + 1}`} aria-label="Nome do novo módulo" className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:border-black" />
            <button disabled={!!busy} className={quietBtn}><Plus size={14} /> Novo módulo</button>
          </form>
        </>
      ))}

      {edit && current && (
        <LessonPanel
          key={`${edit.kind}${edit.id}`}
          target={edit.kind === "aula" ? { kind: "aula", item: current as Lesson } : { kind: "modulo", item: current as Module }}
          materials={d.materials}
          onClose={() => setEdit(null)}
          onChanged={load}
        />
      )}
    </div>
  );
}
