"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, PlayCircle, Loader2, Trash2, Upload, Link2, ImagePlus, X, Layers, Pencil } from "lucide-react";
import CourseEditor from "@/components/admin/CourseEditor";
import { supabase } from "@/lib/supabase/client";
import PageHeader from "@/components/layout/PageHeader";
import { parseYouTubeId, youtubeThumb } from "@/lib/youtube";
import { formatSize, isExternal, type CourseRow } from "@/lib/coursesClient";

async function api(method: "GET" | "POST" | "DELETE", body?: unknown, query = "") {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch(`/api/admin/cursos${query}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, json: await res.json().catch(() => ({})) };
}

/** Envia um arquivo direto do navegador para o Supabase (curso → privado, capa → pública). */
async function uploadFile(file: File, target: "file" | "cover") {
  const up = await api("POST", { action: "upload-url", filename: file.name, target });
  if (!up.ok) throw new Error(up.json.error || "Não foi possível preparar o envio.");
  const { error } = await supabase.storage
    .from(up.json.bucket)
    .uploadToSignedUrl(up.json.path, up.json.token, file, { contentType: file.type || undefined });
  if (error) throw new Error("Falha no envio: " + error.message);
  return { path: up.json.path as string, publicUrl: up.json.publicUrl as string | null };
}

/** Curso completo = montado com módulos e aulas (não é um arquivo único). */
const isFull = (c: CourseRow) => (c.lessons_count ?? 0) > 0 || (!c.file_path && !c.youtube_id);

const TYPE_TEXT = (c: CourseRow) =>
  isFull(c)
    ? `Curso completo · ${c.lessons_count ?? 0} aula${c.lessons_count === 1 ? "" : "s"}`
    : c.kind === "youtube"
      ? "YouTube"
      : `${c.kind === "pdf" ? "PDF" : "Vídeo"}${isExternal(c) ? " (link)" : ""}`;

const input =
  "mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-[14px] outline-none focus:border-black";

export default function AdminCursosPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(false);

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [format, setFormat] = useState<"completo" | "unico">("completo");
  const [editing, setEditing] = useState<number | null>(null);
  const [modulesReady, setModulesReady] = useState(true);
  const [mode, setMode] = useState<"arquivo" | "link">("arquivo");
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [linkKind, setLinkKind] = useState<"video" | "pdf">("video");
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const swapRef = useRef<HTMLInputElement>(null);
  const [swapId, setSwapId] = useState<number | null>(null);
  const [swapping, setSwapping] = useState<number | null>(null);

  const ytId = mode === "link" ? parseYouTubeId(link) : null;

  async function reload() {
    const { json } = await api("GET");
    setCourses(json.courses || []);
    setSetupNeeded(!!json.setupNeeded);
    setModulesReady(json.modulesReady !== false);
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, []);

  function pickCover(f: File | null) {
    setCover(f);
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverPreview(f ? URL.createObjectURL(f) : null);
  }

  // o tipo do link é sugerido pelo endereço (.pdf → PDF)
  function changeLink(v: string) {
    setLink(v);
    if (/\.pdf(\?|#|$)/i.test(v.trim())) setLinkKind("pdf");
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setOk("");
    if (!title.trim()) return setErr("Dê um título ao curso.");
    if (cover && !cover.type.startsWith("image/")) return setErr("A capa precisa ser uma imagem (JPG, PNG ou WEBP).");

    try {
      // curso completo: cria o rascunho e abre o editor de módulos e aulas
      if (format === "completo") {
        let cover_url: string | undefined;
        if (cover) {
          setStep("Enviando capa…");
          cover_url = (await uploadFile(cover, "cover")).publicUrl || undefined;
        }
        setStep("Criando curso…");
        const { ok: good, json } = await api("POST", { action: "create-draft", title, description: desc, cover_url });
        if (!good) return setErr(json.error || "Não foi possível criar o curso.");
        setTitle("");
        setDesc("");
        pickCover(null);
        if (coverRef.current) coverRef.current.value = "";
        setEditing(json.id as number);
        return;
      }

      // conteúdo
      let payload: Record<string, unknown>;
      if (mode === "link") {
        const url = link.trim();
        if (!url) return setErr("Cole o link do vídeo ou do PDF.");
        if (ytId) payload = { kind: "youtube", youtube_id: ytId };
        else if (/^https?:\/\//i.test(url)) payload = { kind: linkKind, file_path: url };
        else return setErr("O link precisa começar com https://");
      } else {
        if (!file) return setErr("Escolha um PDF ou um vídeo.");
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        if (!isPdf && !file.type.startsWith("video/")) return setErr("Envie um arquivo PDF ou de vídeo.");
        setStep(`Enviando arquivo (${formatSize(file.size)})…`);
        const up = await uploadFile(file, "file");
        payload = { kind: isPdf ? "pdf" : "video", file_path: up.path, file_size: file.size };
      }

      // capa (opcional)
      let cover_url: string | undefined;
      if (cover) {
        setStep("Enviando capa…");
        cover_url = (await uploadFile(cover, "cover")).publicUrl || undefined;
      }

      setStep("Publicando…");
      const { ok: good, json } = await api("POST", { action: "create", title, description: desc, cover_url, ...payload });
      if (!good) return setErr(json.error || "Não foi possível publicar.");

      setOk("Curso publicado. Já aparece no painel de todos os colunistas, que também receberam um aviso.");
      setTitle("");
      setDesc("");
      setFile(null);
      setLink("");
      pickCover(null);
      if (fileRef.current) fileRef.current.value = "";
      if (coverRef.current) coverRef.current.value = "";
      reload();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Não foi possível publicar.");
    } finally {
      setStep("");
    }
  }

  // trocar a capa de um curso já publicado
  async function swapCover(f: File | null) {
    const id = swapId;
    if (swapRef.current) swapRef.current.value = "";
    if (!f || !id) return;
    if (!f.type.startsWith("image/")) return alert("A capa precisa ser uma imagem.");
    setSwapping(id);
    try {
      const up = await uploadFile(f, "cover");
      const { ok: good, json } = await api("POST", { action: "update", id, cover_url: up.publicUrl });
      if (!good) throw new Error(json.error);
      await reload();
    } catch (e2) {
      alert(e2 instanceof Error && e2.message ? e2.message : "Não foi possível trocar a capa.");
    } finally {
      setSwapping(null);
      setSwapId(null);
    }
  }

  async function remove(c: CourseRow) {
    if (!confirm(`Remover "${c.title}"? Ele some do painel dos colunistas.`)) return;
    const { ok: good, json } = await api("DELETE", undefined, `?id=${c.id}`);
    if (!good) return alert(json.error || "Não foi possível remover.");
    setCourses((list) => list.filter((x) => x.id !== c.id));
  }

  const busy = !!step;
  const thumbOf = (c: CourseRow) => c.cover_url || (c.youtube_id ? youtubeThumb(c.youtube_id) : null);

  if (editing)
    return (
      <>
        <PageHeader title="Cursos" description="Módulos e aulas do curso" />
        <CourseEditor
          courseId={editing}
          api={api}
          uploadFile={uploadFile}
          onClose={() => {
            setEditing(null);
            reload();
          }}
        />
      </>
    );

  return (
    <>
      <PageHeader title="Cursos" description="Materiais que aparecem no painel de todos os colunistas" />
      <div className="max-w-3xl space-y-5 p-6 md:p-8">
        {setupNeeded && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">
            <b>Falta um passo no Supabase:</b> rode o script <code>supabase/migrations/0033_cursos_capas.sql</code> no SQL Editor
            para ativar as capas.
          </div>
        )}

        <form onSubmit={publish} className="rounded-2xl border border-gray-100 bg-white p-5">
          <p className="mb-4 text-[14px] font-bold text-black">Novo curso</p>

          <div className="grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
            {/* CAPA */}
            <div>
              <span className="block text-[12px] font-semibold text-gray-500">Capa (opcional)</span>
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="relative mt-1 flex aspect-square w-full max-w-[180px] items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 text-gray-400 transition hover:border-gray-400"
              >
                {coverPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverPreview} alt="Prévia da capa" className="absolute inset-0 h-full w-full object-cover" />
                ) : ytId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={youtubeThumb(ytId)} alt="Miniatura do vídeo" className="absolute inset-0 h-full w-full object-cover opacity-70" />
                ) : (
                  <span className="flex flex-col items-center gap-1.5 px-3 text-center text-[12px]">
                    <ImagePlus size={22} />
                    Escolher imagem
                  </span>
                )}
              </button>
              {cover && (
                <button type="button" onClick={() => pickCover(null)} className="mt-1.5 flex items-center gap-1 text-[12px] text-gray-500 hover:text-red-600">
                  <X size={12} /> Remover capa
                </button>
              )}
              <p className="mt-1.5 text-[11px] leading-snug text-gray-400">Quadrada, 1080×1080 fica perfeita. Sem capa, o site cria uma automática.</p>
              <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickCover(e.target.files?.[0] ?? null)} />
            </div>

            {/* DADOS */}
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-gray-500" htmlFor="curso-titulo">Título</label>
              <input id="curso-titulo" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="Ex.: Manual Editorial — Redação para Jornalistas" className={input} />

              <label className="mt-3 block text-[12px] font-semibold text-gray-500" htmlFor="curso-desc">Descrição</label>
              <textarea
                id="curso-desc"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={600}
                rows={3}
                placeholder="O que o colunista vai aprender com este material"
                className={`${input} resize-none`}
              />

              <span className="mt-3 block text-[12px] font-semibold text-gray-500">Formato</span>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {([
                  ["completo", "Curso completo", "Módulos com várias aulas: vídeos, PDFs e links", Layers],
                  ["unico", "Material único", "Um só PDF, vídeo ou link", FileText],
                ] as const).map(([k, label, hint, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFormat(k)}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                      format === k ? "border-black bg-gray-50" : "border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    <Icon size={17} className="mt-0.5 shrink-0" />
                    <span>
                      <span className="block text-[13px] font-semibold text-black">{label}</span>
                      <span className="block text-[11.5px] leading-snug text-gray-500">{hint}</span>
                    </span>
                  </button>
                ))}
              </div>
              {format === "completo" && !modulesReady && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                  Para usar módulos e aulas, rode antes o script <code>supabase/migrations/0037_cursos_modulos_aulas.sql</code> no SQL Editor do Supabase.
                </p>
              )}

              {format === "unico" && (
              <>
              <span className="mt-3 block text-[12px] font-semibold text-gray-500">Conteúdo</span>
              <div className="mt-1 inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1">
                {([
                  ["arquivo", "Enviar arquivo", Upload],
                  ["link", "Colar link", Link2],
                ] as const).map(([k, label, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMode(k)}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition ${
                      mode === k ? "bg-white text-black shadow-sm" : "text-gray-500 hover:text-black"
                    }`}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>

              {mode === "arquivo" ? (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/pdf,video/*"
                    aria-label="Arquivo do curso (PDF ou vídeo)"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="mt-2 block w-full rounded-xl border border-gray-200 px-3 py-2 text-[13px] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0b0b0c] file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-white"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">{file ? `${file.name} · ${formatSize(file.size)}` : "PDF ou vídeo (até 50 MB no plano gratuito do Supabase)."}</p>
                </>
              ) : (
                <>
                  <input
                    value={link}
                    onChange={(e) => changeLink(e.target.value)}
                    aria-label="Link do curso"
                    placeholder="Link do YouTube, de um vídeo ou de um PDF"
                    className={`${input} mt-2`}
                  />
                  {ytId ? (
                    <p className="mt-1 text-[11px] text-emerald-700">Vídeo do YouTube reconhecido.</p>
                  ) : (
                    <div className="mt-2 flex items-center gap-2 text-[12px] text-gray-500">
                      É um:
                      {(["video", "pdf"] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setLinkKind(k)}
                          className={`rounded-full px-3 py-1 font-semibold transition ${linkKind === k ? "bg-[#0b0b0c] text-white" : "bg-gray-100 text-gray-600"}`}
                        >
                          {k === "video" ? "Vídeo" : "PDF"}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
              </>
              )}
            </div>
          </div>

          {err && <p className="mt-4 text-[13px] text-red-600">{err}</p>}
          {ok && <p className="mt-4 text-[13px] text-emerald-700">{ok}</p>}

          <div className="mt-4 flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
            {step && <span className="text-[12px] text-gray-400">{step}</span>}
            <button disabled={busy} className="flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-50">
              {busy ? <Loader2 size={14} className="animate-spin" /> : format === "completo" ? <Layers size={14} /> : <Upload size={14} />}{" "}
              {format === "completo" ? "Criar curso e adicionar aulas" : "Publicar curso"}
            </button>
          </div>
        </form>

        <div>
          <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wider text-gray-400">Publicados</p>
          <input ref={swapRef} type="file" accept="image/*" className="hidden" onChange={(e) => swapCover(e.target.files?.[0] ?? null)} />
          {loading ? (
            <p className="text-sm text-zinc-400">Carregando…</p>
          ) : courses.length === 0 ? (
            <p className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-[13px] text-gray-500">Nenhum curso publicado ainda.</p>
          ) : (
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white">
              {courses.map((c) => {
                const Icon = isFull(c) ? Layers : c.kind === "pdf" ? FileText : PlayCircle;
                const thumb = thumbOf(c);
                return (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-gray-400">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <Icon size={20} />
                      )}
                      {swapping === c.id && (
                        <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                          <Loader2 size={16} className="animate-spin text-black" />
                        </span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-[14px] font-semibold text-black">
                        <span className="truncate">{c.title}</span>
                        {c.published === false && (
                          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-700">Rascunho</span>
                        )}
                      </p>
                      <p className="text-[12px] text-gray-400">
                        {[TYPE_TEXT(c), formatSize(c.file_size), new Date(c.created_at).toLocaleDateString("pt-BR")].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {isFull(c) && (
                      <button
                        onClick={() => setEditing(c.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0b0b0c] px-2.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#E0263B]"
                      >
                        <Pencil size={13} /> <span className="hidden sm:inline">Conteúdo</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setSwapId(c.id);
                        swapRef.current?.click();
                      }}
                      disabled={swapping !== null}
                      className="hidden shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] font-semibold text-gray-600 hover:border-gray-400 sm:inline-flex"
                    >
                      <ImagePlus size={13} /> {c.cover_url ? "Trocar capa" : "Pôr capa"}
                    </button>
                    <button
                      onClick={() => {
                        setSwapId(c.id);
                        swapRef.current?.click();
                      }}
                      aria-label="Trocar capa"
                      className="text-gray-400 hover:text-black sm:hidden"
                    >
                      <ImagePlus size={16} />
                    </button>
                    <button onClick={() => remove(c)} className="text-gray-300 hover:text-red-600" aria-label={`Remover ${c.title}`}>
                      <Trash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
