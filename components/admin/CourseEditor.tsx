"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Upload,
  Link2,
  FileText,
  PlayCircle,
  MonitorPlay,
  Loader2,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { parseYouTubeId } from "@/lib/youtube";
import { formatSize, lessonKindOf, titleFromFile, type CourseRow, type LessonRow, type ModuleRow } from "@/lib/coursesClient";

type Api = (
  method: "GET" | "POST" | "DELETE",
  body?: unknown,
  query?: string
) => Promise<{ ok: boolean; json: Record<string, unknown> & { error?: string } }>;
type Upload = (file: File, target: "file" | "cover") => Promise<{ path: string; publicUrl: string | null }>;

/** Envio em andamento (um por arquivo). */
type Job = { key: string; moduleId: number; name: string; size: number; state: "fila" | "enviando" | "ok" | "erro"; msg?: string };

const MAX_FILE = 50 * 1024 * 1024; // limite por arquivo do plano gratuito do Supabase

const lessonIcon = (k: string) => (k === "pdf" ? FileText : k === "youtube" ? MonitorPlay : PlayCircle);
const lessonType = (l: LessonRow) =>
  l.kind === "pdf" ? "PDF" : l.kind === "youtube" ? "YouTube" : /^https?:\/\//i.test(l.file_path || "") ? "Vídeo (link)" : "Vídeo";

const field =
  "w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-[14px] outline-none transition hover:border-gray-200 focus:border-black focus:bg-white";

/**
 * Editor de curso completo (painel admin):
 * Curso → Módulos (temas) → Aulas (vídeos, PDFs, YouTube ou links).
 * Vários arquivos de uma vez; renomear, reordenar, excluir e publicar.
 */
export default function CourseEditor({
  courseId,
  api,
  uploadFile,
  onClose,
}: {
  courseId: number;
  api: Api;
  uploadFile: Upload;
  onClose: () => void;
}) {
  const [course, setCourse] = useState<CourseRow | null>(null);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [newModule, setNewModule] = useState("");
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [linkFor, setLinkFor] = useState<number | null>(null);
  const [link, setLink] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const fileInputs = useRef<Record<number, HTMLInputElement | null>>({});

  const load = useCallback(async () => {
    const { ok, json } = await api("GET", undefined, `?id=${courseId}`);
    if (!ok) {
      setErr(json.error || "Não foi possível abrir o curso.");
      setLoading(false);
      return;
    }
    setCourse(json.course as CourseRow);
    setModules((json.modules as ModuleRow[]) || []);
    setSetupNeeded(!!json.setupNeeded);
    setLoading(false);
  }, [api, courseId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  /** Executa uma ação e recarrega a grade. */
  async function run(label: string, body: Record<string, unknown>) {
    setErr("");
    setBusy(label);
    const { ok, json } = await api("POST", body);
    setBusy("");
    if (!ok) {
      setErr(json.error || "Não foi possível salvar.");
      return false;
    }
    await load();
    return true;
  }

  const patchJob = (key: string, p: Partial<Job>) => setJobs((js) => js.map((j) => (j.key === key ? { ...j, ...p } : j)));

  /** Vários arquivos de uma vez: cada um vira uma aula, na ordem escolhida. */
  async function addFiles(moduleId: number, list: FileList | null) {
    if (!list?.length) return;
    setErr("");
    const files = Array.from(list).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true }));
    const batch: Job[] = files.map((f, i) => ({
      key: `${Date.now()}-${i}-${f.name}`,
      moduleId,
      name: f.name,
      size: f.size,
      state: "fila",
    }));
    setJobs((js) => [...js.filter((j) => j.state !== "ok"), ...batch]);

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const job = batch[i];
      const kind = lessonKindOf(f);
      if (!kind) {
        patchJob(job.key, { state: "erro", msg: "Só PDF ou vídeo" });
        continue;
      }
      if (f.size > MAX_FILE) {
        patchJob(job.key, { state: "erro", msg: "Acima de 50 MB — use um link (ex.: YouTube não listado)" });
        continue;
      }
      patchJob(job.key, { state: "enviando" });
      try {
        const up = await uploadFile(f, "file");
        const { ok, json } = await api("POST", {
          action: "lesson-create",
          module_id: moduleId,
          title: titleFromFile(f.name),
          kind,
          file_path: up.path,
          file_size: f.size,
        });
        if (!ok) throw new Error(json.error || "Não foi possível salvar a aula.");
        const lesson = json.lesson as LessonRow;
        setModules((ms) => ms.map((m) => (m.id === moduleId ? { ...m, lessons: [...m.lessons, lesson] } : m)));
        patchJob(job.key, { state: "ok" });
      } catch (e) {
        patchJob(job.key, { state: "erro", msg: e instanceof Error ? e.message : "Falha no envio" });
      }
    }
    const input = fileInputs.current[moduleId];
    if (input) input.value = "";
  }

  async function addLink(moduleId: number) {
    const url = link.trim();
    if (!url) return setErr("Cole o link da aula.");
    const yt = parseYouTubeId(url);
    if (!yt && !/^https?:\/\//i.test(url)) return setErr("O link precisa começar com https://");
    const kind = yt ? "youtube" : /\.pdf(\?|#|$)/i.test(url) ? "pdf" : "video";
    const done = await run("link", {
      action: "lesson-create",
      module_id: moduleId,
      title: linkTitle.trim() || (yt ? "Videoaula" : "Aula"),
      kind,
      ...(yt ? { youtube_id: yt } : { file_path: url }),
    });
    if (done) {
      setLink("");
      setLinkTitle("");
      setLinkFor(null);
    }
  }

  async function removeModule(m: ModuleRow) {
    const n = m.lessons.length;
    if (!confirm(`Excluir o módulo "${m.title}"${n ? ` e as ${n} aula(s) dele` : ""}?`)) return;
    await run("module", { action: "module-delete", id: m.id });
  }

  async function removeLesson(l: LessonRow) {
    if (!confirm(`Excluir a aula "${l.title}"?`)) return;
    await run("lesson", { action: "lesson-delete", id: l.id });
  }

  async function createModule() {
    const title = newModule.trim() || `Módulo ${modules.length + 1}`;
    if (await run("new-module", { action: "module-create", course_id: courseId, title })) setNewModule("");
  }

  const total = modules.reduce((n, m) => n + m.lessons.length, 0);
  const sending = jobs.some((j) => j.state === "fila" || j.state === "enviando");
  const published = course?.published !== false;

  if (loading)
    return (
      <div className="flex items-center gap-2 p-8 text-[13px] text-gray-500">
        <Loader2 size={16} className="animate-spin" /> Abrindo o curso…
      </div>
    );

  return (
    <div className="max-w-3xl space-y-4 p-6 md:p-8">
      <button onClick={onClose} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gray-500 hover:text-black">
        <ArrowLeft size={15} /> Todos os cursos
      </button>

      {setupNeeded && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">
          <b>Falta um passo no Supabase:</b> rode o script <code>supabase/migrations/0037_cursos_modulos_aulas.sql</code> no
          SQL Editor para ativar módulos e aulas.
        </div>
      )}

      {/* Cabeçalho do curso + publicar */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5">
        {course?.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.cover_url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
              published ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
            }`}
          >
            {published ? "Publicado" : "Rascunho"}
          </span>
          <p className="mt-1 truncate text-[17px] font-bold text-black">{course?.title}</p>
          <p className="text-[12px] text-gray-400">
            {modules.length} módulo{modules.length === 1 ? "" : "s"} · {total} aula{total === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {published ? (
            <button
              onClick={() => run("publish", { action: "publish", id: courseId, published: false })}
              disabled={!!busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 py-2 text-[13px] font-semibold text-gray-700 hover:border-gray-400 disabled:opacity-50"
            >
              <EyeOff size={14} /> Voltar para rascunho
            </button>
          ) : (
            <>
              <button
                onClick={() => run("publish", { action: "publish", id: courseId, published: true, notify })}
                disabled={!!busy || sending || total === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-40"
              >
                {busy === "publish" ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Publicar curso
              </button>
              <label className="flex items-center gap-1.5 text-[12px] text-gray-500">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Avisar os colunistas
              </label>
            </>
          )}
        </div>
      </div>

      {err && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-700">{err}</p>}

      {/* Módulos */}
      {modules.map((m, mi) => (
        <section key={m.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
          <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/60 px-3 py-2.5">
            <span className="shrink-0 pl-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">Módulo {mi + 1}</span>
            <input
              defaultValue={m.title}
              aria-label="Nome do módulo"
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== m.title) run("rename", { action: "module-update", id: m.id, title: v });
              }}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              className={`${field} min-w-0 flex-1 font-bold`}
            />
            <button
              onClick={() => run("move", { action: "module-move", id: m.id, dir: -1 })}
              disabled={mi === 0 || !!busy}
              aria-label="Subir módulo"
              className="rounded p-1 text-gray-400 hover:text-black disabled:opacity-30"
            >
              <ArrowUp size={15} />
            </button>
            <button
              onClick={() => run("move", { action: "module-move", id: m.id, dir: 1 })}
              disabled={mi === modules.length - 1 || !!busy}
              aria-label="Descer módulo"
              className="rounded p-1 text-gray-400 hover:text-black disabled:opacity-30"
            >
              <ArrowDown size={15} />
            </button>
            <button onClick={() => removeModule(m)} aria-label="Excluir módulo" className="rounded p-1 text-gray-300 hover:text-red-600">
              <Trash2 size={15} />
            </button>
          </div>

          {/* Aulas */}
          <ul className="divide-y divide-gray-50">
            {m.lessons.map((l, li) => {
              const Icon = lessonIcon(l.kind);
              return (
                <li key={l.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <input
                      defaultValue={l.title}
                      aria-label="Nome da aula"
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== l.title) run("rename", { action: "lesson-update", id: l.id, title: v });
                      }}
                      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                      className={field}
                    />
                    <p className="px-2 text-[11px] text-gray-400">
                      Aula {li + 1} · {lessonType(l)}
                      {l.file_size ? ` · ${formatSize(l.file_size)}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => run("move", { action: "lesson-move", id: l.id, dir: -1 })}
                    disabled={li === 0 || !!busy}
                    aria-label="Subir aula"
                    className="rounded p-1 text-gray-400 hover:text-black disabled:opacity-30"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    onClick={() => run("move", { action: "lesson-move", id: l.id, dir: 1 })}
                    disabled={li === m.lessons.length - 1 || !!busy}
                    aria-label="Descer aula"
                    className="rounded p-1 text-gray-400 hover:text-black disabled:opacity-30"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button onClick={() => removeLesson(l)} aria-label="Excluir aula" className="rounded p-1 text-gray-300 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}

            {/* envios em andamento deste módulo */}
            {jobs
              .filter((j) => j.moduleId === m.id && j.state !== "ok")
              .map((j) => (
                <li key={j.key} className="flex items-center gap-2 px-3 py-2 text-[13px]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center">
                    {j.state === "erro" ? (
                      <AlertCircle size={16} className="text-red-500" />
                    ) : j.state === "fila" ? (
                      <span className="h-2 w-2 rounded-full bg-gray-300" />
                    ) : (
                      <Loader2 size={16} className="animate-spin text-gray-500" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-gray-600">
                    {j.name} <span className="text-gray-400">· {formatSize(j.size)}</span>
                  </span>
                  <span className={`shrink-0 text-[12px] ${j.state === "erro" ? "text-red-600" : "text-gray-400"}`}>
                    {j.state === "erro" ? j.msg : j.state === "fila" ? "Na fila" : "Enviando…"}
                  </span>
                </li>
              ))}

            {m.lessons.length === 0 && !jobs.some((j) => j.moduleId === m.id && j.state !== "ok") && (
              <li className="px-4 py-4 text-[13px] text-gray-400">Nenhuma aula neste módulo ainda.</li>
            )}
          </ul>

          {/* Adicionar aulas */}
          <div className="border-t border-gray-100 px-3 py-2.5">
            {linkFor === m.id ? (
              <div className="space-y-2">
                <input
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="Link do YouTube, de um vídeo ou de um PDF (https://…)"
                  aria-label="Link da aula"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:border-black"
                  autoFocus
                />
                <input
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Nome da aula"
                  aria-label="Nome da aula do link"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:border-black"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setLinkFor(null)} className="rounded-lg px-3 py-1.5 text-[12px] font-semibold text-gray-500 hover:text-black">
                    Cancelar
                  </button>
                  <button
                    onClick={() => addLink(m.id)}
                    disabled={!!busy}
                    className="rounded-lg bg-[#0b0b0c] px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    Adicionar aula
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => fileInputs.current[m.id]?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#E0263B]"
                >
                  <Upload size={13} /> Adicionar aulas (vídeos e PDFs)
                </button>
                <button
                  onClick={() => {
                    setLinkFor(m.id);
                    setLink("");
                    setLinkTitle("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-[12.5px] font-semibold text-gray-700 hover:border-gray-400"
                >
                  <Link2 size={13} /> Colar link
                </button>
                <span className="text-[11px] text-gray-400">Pode escolher vários arquivos de uma vez · até 50 MB cada</span>
                <input
                  ref={(el) => {
                    fileInputs.current[m.id] = el;
                  }}
                  type="file"
                  multiple
                  accept="application/pdf,video/*,.pdf,.mp4,.mov,.m4v,.webm"
                  className="hidden"
                  aria-label="Arquivos das aulas"
                  onChange={(e) => addFiles(m.id, e.target.files)}
                />
              </div>
            )}
          </div>
        </section>
      ))}

      {/* Novo módulo */}
      <div className="flex items-center gap-2 rounded-2xl border border-dashed border-gray-200 bg-white p-3">
        <input
          value={newModule}
          onChange={(e) => setNewModule(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createModule()}
          placeholder={`Nome do módulo ${modules.length + 1} (ex.: Apuração e fontes)`}
          aria-label="Nome do novo módulo"
          className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:border-black"
        />
        <button
          onClick={createModule}
          disabled={!!busy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-[13px] font-semibold text-gray-700 hover:border-gray-400 disabled:opacity-50"
        >
          {busy === "new-module" ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Novo módulo
        </button>
      </div>

      {!published && total > 0 && !sending && (
        <p className="flex items-center gap-1.5 px-1 text-[12px] text-gray-500">
          <Check size={13} className="text-emerald-600" /> Quando terminar, clique em <b>Publicar curso</b> lá em cima.
        </p>
      )}
    </div>
  );
}
