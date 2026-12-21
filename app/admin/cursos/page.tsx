"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, PlayCircle, Loader2, Trash2, Upload, Link2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import PageHeader from "@/components/layout/PageHeader";
import { parseYouTubeId } from "@/lib/youtube";
import { formatSize, KIND_TEXT, type CourseRow } from "@/lib/coursesClient";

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

export default function AdminCursosPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(false);

  const [mode, setMode] = useState<"arquivo" | "youtube">("arquivo");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [yt, setYt] = useState("");
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function reload() {
    const { json } = await api("GET");
    setCourses(json.courses || []);
    setSetupNeeded(!!json.setupNeeded);
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, []);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setOk("");
    if (!title.trim()) return setErr("Dê um título ao curso.");

    try {
      if (mode === "youtube") {
        const id = parseYouTubeId(yt);
        if (!id) return setErr("Não reconheci o link do YouTube.");
        setStep("Publicando…");
        const { ok: good, json } = await api("POST", { action: "create", title, description: desc, kind: "youtube", youtube_id: id });
        if (!good) return setErr(json.error || "Não foi possível publicar.");
      } else {
        if (!file) return setErr("Escolha um PDF ou um vídeo.");
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        const isVideo = file.type.startsWith("video/");
        if (!isPdf && !isVideo) return setErr("Envie um arquivo PDF ou de vídeo.");

        // 1) pega um link de envio e manda o arquivo direto para o Supabase (pasta privada)
        setStep("Preparando envio…");
        const up = await api("POST", { action: "upload-url", filename: file.name });
        if (!up.ok) return setErr(up.json.error || "Não foi possível preparar o envio.");
        setStep(`Enviando ${formatSize(file.size)}…`);
        const { error: upErr } = await supabase.storage
          .from("cursos")
          .uploadToSignedUrl(up.json.path, up.json.token, file, { contentType: file.type || (isPdf ? "application/pdf" : "video/mp4") });
        if (upErr) return setErr("Falha no envio do arquivo: " + upErr.message);

        // 2) publica para os colunistas
        setStep("Publicando…");
        const { ok: good, json } = await api("POST", {
          action: "create",
          title,
          description: desc,
          kind: isPdf ? "pdf" : "video",
          file_path: up.json.path,
          file_size: file.size,
        });
        if (!good) return setErr(json.error || "Não foi possível publicar.");
      }
      setOk("Curso publicado. Já aparece no painel de todos os colunistas, que também receberam um aviso.");
      setTitle("");
      setDesc("");
      setFile(null);
      setYt("");
      if (fileRef.current) fileRef.current.value = "";
      reload();
    } finally {
      setStep("");
    }
  }

  async function remove(c: CourseRow) {
    if (!confirm(`Remover "${c.title}"? Ele some do painel dos colunistas.`)) return;
    const { ok: good, json } = await api("DELETE", undefined, `?id=${c.id}`);
    if (!good) return alert(json.error || "Não foi possível remover.");
    setCourses((list) => list.filter((x) => x.id !== c.id));
  }

  const busy = !!step;

  return (
    <>
      <PageHeader title="Cursos" description="Materiais que aparecem no painel de todos os colunistas" />
      <div className="max-w-3xl space-y-5 p-6 md:p-8">
        {setupNeeded && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">
            <b>Falta um passo no Supabase:</b> rode o script <code>supabase/migrations/0032_colunistas_avisos_cursos.sql</code> no SQL
            Editor para ativar os cursos.
          </div>
        )}

        <form onSubmit={publish} className="rounded-2xl border border-gray-100 bg-white p-5">
          <div className="mb-4 inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1">
            {([
              ["arquivo", "PDF ou vídeo", Upload],
              ["youtube", "Link do YouTube", Link2],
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

          <label className="block text-[12px] font-semibold text-gray-500" htmlFor="curso-titulo">Título</label>
          <input
            id="curso-titulo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            placeholder="Ex.: Manual Editorial — Redação para Jornalistas"
            className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-[14px] outline-none focus:border-black"
          />

          <label className="mt-3 block text-[12px] font-semibold text-gray-500" htmlFor="curso-desc">Descrição curta (opcional)</label>
          <input
            id="curso-desc"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            maxLength={160}
            placeholder="Ex.: Como apurar, escrever e revisar uma matéria"
            className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-[14px] outline-none focus:border-black"
          />

          {mode === "arquivo" ? (
            <>
              <label className="mt-3 block text-[12px] font-semibold text-gray-500" htmlFor="curso-arquivo">Arquivo</label>
              <input
                id="curso-arquivo"
                ref={fileRef}
                type="file"
                accept="application/pdf,video/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full rounded-xl border border-gray-200 px-3 py-2 text-[13px] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0b0b0c] file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-white"
              />
              {file && <p className="mt-1 text-[12px] text-gray-400">{file.name} · {formatSize(file.size)}</p>}
            </>
          ) : (
            <>
              <label className="mt-3 block text-[12px] font-semibold text-gray-500" htmlFor="curso-yt">Link do YouTube</label>
              <input
                id="curso-yt"
                value={yt}
                onChange={(e) => setYt(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-[14px] outline-none focus:border-black"
              />
            </>
          )}

          {err && <p className="mt-3 text-[13px] text-red-600">{err}</p>}
          {ok && <p className="mt-3 text-[13px] text-emerald-700">{ok}</p>}

          <div className="mt-4 flex items-center justify-end gap-3">
            {step && <span className="text-[12px] text-gray-400">{step}</span>}
            <button
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-50"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Publicar curso
            </button>
          </div>
        </form>

        <div>
          <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wider text-gray-400">Publicados</p>
          {loading ? (
            <p className="text-sm text-zinc-400">Carregando…</p>
          ) : courses.length === 0 ? (
            <p className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-[13px] text-gray-500">Nenhum curso publicado ainda.</p>
          ) : (
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white">
              {courses.map((c) => {
                const Icon = c.kind === "pdf" ? FileText : PlayCircle;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <Icon size={18} className="shrink-0 text-gray-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-black">{c.title}</p>
                      <p className="text-[12px] text-gray-400">
                        {[c.kind === "youtube" ? "YouTube" : KIND_TEXT[c.kind], formatSize(c.file_size), new Date(c.created_at).toLocaleDateString("pt-BR")]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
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
