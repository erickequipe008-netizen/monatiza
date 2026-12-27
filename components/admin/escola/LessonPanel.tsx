"use client";

import { useRef, useState } from "react";
import { FileText, Link2, Loader2, Trash2, Upload, X } from "lucide-react";
import { formatSize } from "@/lib/coursesClient";
import type { Lesson, Material, Module } from "@/lib/lmsCore";
import { box, Btn, Check, Err, escolaApi, Label, quietBtn, uploadFile } from "./ui";

type Target = { kind: "aula"; item: Lesson } | { kind: "modulo"; item: Module };

/** Ficha da aula ou do módulo, com os materiais vinculados. */
export default function LessonPanel({ target, materials, onClose, onChanged }: { target: Target; materials: Material[]; onClose: () => void; onChanged: () => Promise<void> }) {
  const lesson = target.kind === "aula" ? target.item : null;
  const it = target.item as Lesson & Module;
  const [f, setF] = useState({
    title: it.title,
    objective: it.objective || "",
    description: it.description || "",
    body: lesson?.body || "",
    summary: lesson?.summary || "",
    duration_minutes: lesson?.duration_minutes ? String(lesson.duration_minutes) : "",
    required: lesson?.required !== false,
    published: it.published !== false,
  });
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [link, setLink] = useState<{ title: string; url: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const own = materials.filter((m) => (lesson ? m.lesson_id === it.id : m.module_id === it.id));
  const ref = lesson ? { lesson_id: it.id } : { module_id: it.id };
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });

  async function run(label: string, body: object) {
    setBusy(label);
    setErr("");
    const { ok, json } = await escolaApi(body);
    if (ok) await onChanged();
    else setErr(json.error || "Não foi possível salvar.");
    setBusy("");
    return ok;
  }

  async function send(list: FileList | null) {
    for (const x of Array.from(list || [])) {
      setBusy("file");
      setErr("");
      try {
        const up = await uploadFile(x, "file");
        if (!(await run("file", { action: "material-novo", ...ref, title: x.name.replace(/\.[^.]+$/, ""), file_path: up.path, file_size: x.size }))) break;
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Falha no envio");
        break;
      }
    }
    setBusy("");
    if (file.current) file.current.value = "";
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/40" onClick={onClose}>
      <div role="dialog" aria-label={lesson ? "Editar aula" : "Editar módulo"} className="h-full w-full max-w-[560px] overflow-y-auto bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-black">{lesson ? "Aula" : "Módulo"}</h2>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run("save", { action: lesson ? "aula-ficha" : "modulo-ficha", id: it.id, ...f })) onClose();
          }}
        >
          <Label t="Título"><input required maxLength={160} value={f.title} onChange={(e) => set({ title: e.target.value })} className={box} /></Label>
          <Label t="Objetivo"><textarea rows={2} value={f.objective} onChange={(e) => set({ objective: e.target.value })} className={box} /></Label>
          <Label t="Descrição"><textarea rows={3} value={f.description} onChange={(e) => set({ description: e.target.value })} className={box} /></Label>
          {lesson && (
            <>
              <Label t={lesson.kind === "texto" ? "Texto da aula" : "Texto complementar"}><textarea rows={lesson.kind === "texto" ? 14 : 6} value={f.body} onChange={(e) => set({ body: e.target.value })} className={box} /></Label>
              <Label t="Resumo"><textarea rows={3} value={f.summary} onChange={(e) => set({ summary: e.target.value })} className={box} /></Label>
              <Label t="Duração (minutos)" className="max-w-[160px]"><input inputMode="numeric" value={f.duration_minutes} onChange={(e) => set({ duration_minutes: e.target.value })} className={box} /></Label>
              <Check t="Obrigatória para concluir o curso" on={f.required} set={(v) => set({ required: v })} />
            </>
          )}
          <Check t="Visível para os alunos" on={f.published} set={(v) => set({ published: v })} />
          <Err>{err}</Err>
          <Btn busy={busy === "save"}>Salvar</Btn>
        </form>

        <h3 className="mb-2 mt-8 text-[14px] font-bold text-black">Materiais</h3>
        <ul className="divide-y divide-gray-100">
          {own.map((m) => (
            <li key={m.id} className="flex items-center gap-2.5 py-2 text-[13px]">
              {m.kind === "link" ? <Link2 size={15} className="text-gray-400" /> : <FileText size={15} className="text-gray-400" />}
              <span className="min-w-0 flex-1 truncate">{m.title}</span>
              <span className="text-[12px] text-gray-400">{formatSize(m.file_size)}</span>
              <button aria-label={`Excluir ${m.title}`} disabled={!!busy} onClick={() => confirm(`Excluir o material "${m.title}"?`) && run("del", { action: "material-excluir", id: m.id })} className="p-1 text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
        {link ? (
          <div className="mt-2 space-y-2">
            <input autoFocus placeholder="Nome do material" value={link.title} onChange={(e) => setLink({ ...link, title: e.target.value })} className={box} />
            <input placeholder="https://" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} className={box} />
            <div className="flex gap-2">
              <Btn
                type="button"
                busy={busy === "link"}
                onClick={async () => {
                  if (!/^https?:\/\//i.test(link.url.trim())) return setErr("O link precisa começar com https://");
                  if (await run("link", { action: "material-novo", ...ref, title: link.title, file_path: link.url.trim() })) setLink(null);
                }}
              >
                Adicionar
              </Btn>
              <button onClick={() => setLink(null)} className={quietBtn}>Cancelar</button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex gap-2">
            <button onClick={() => file.current?.click()} disabled={!!busy} className={quietBtn}>{busy === "file" ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Enviar arquivos</button>
            <button onClick={() => setLink({ title: "", url: "" })} className={quietBtn}><Link2 size={13} /> Colar link</button>
            <input ref={file} type="file" multiple className="hidden" aria-label="Arquivos do material" onChange={(e) => send(e.target.files)} />
          </div>
        )}
      </div>
    </div>
  );
}
