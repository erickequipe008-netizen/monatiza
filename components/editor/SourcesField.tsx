"use client";

import { Plus, Trash2 } from "lucide-react";

export type Source = { name: string; url: string };

/** Lista de fontes da matéria (nome + link). Aparece no bloco "Fontes" da página. */
export default function SourcesField({ value, onChange }: { value: Source[]; onChange: (v: Source[]) => void }) {
  const set = (i: number, patch: Partial<Source>) => onChange(value.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const input = "w-full rounded-xl border border-[#e5e5e5] bg-white px-3 py-2 text-[13px] text-[#0b0b0c] outline-none focus:border-[#0b0b0c]";
  return (
    <div className="space-y-2">
      {value.length === 0 && (
        <p className="text-[12px] text-zinc-400">Nenhuma fonte ainda. Cite de onde vêm os dados, documentos e declarações.</p>
      )}
      {value.map((s, i) => (
        <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_auto]">
          <input value={s.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="Nome (ex.: IBGE, entrevista com…)" aria-label={`Nome da fonte ${i + 1}`} className={input} />
          <input value={s.url} onChange={(e) => set(i, { url: e.target.value })} placeholder="Link (opcional) https://…" aria-label={`Link da fonte ${i + 1}`} className={input} />
          <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Remover fonte ${i + 1}`} className="justify-self-start rounded-lg p-2 text-zinc-400 hover:text-red-600">
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { name: "", url: "" }])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e5e5] px-3 py-1.5 text-[12px] font-semibold text-zinc-600 hover:border-[#0b0b0c] hover:text-[#0b0b0c]"
      >
        <Plus size={13} /> Adicionar fonte
      </button>
    </div>
  );
}

/** Fontes válidas para gravar (descarta linhas vazias e links inválidos). */
export function cleanSources(list: Source[]) {
  return list
    .map((s) => ({ name: s.name.trim().slice(0, 160), url: s.url.trim() }))
    .filter((s) => s.name)
    .map((s) => ({ name: s.name, ...(/^https?:\/\//i.test(s.url) ? { url: s.url.slice(0, 500) } : {}) }));
}

/** Aviso antes de publicar sem fonte ou sem crédito da foto. Devolve true para seguir. */
export function confirmMissing(sources: { name: string }[], credit: string, hasImage: boolean) {
  const missing: string[] = [];
  if (sources.length === 0) missing.push("fonte");
  if (hasImage && !credit.trim()) missing.push("crédito da foto");
  if (!missing.length) return true;
  return window.confirm(`Esta matéria está sem ${missing.join(" e sem ")}.\n\nPublicar assim mesmo?`);
}

/** Erro de coluna ainda inexistente no banco (script 0036 não rodado). */
export const isMissingColumn = (msg?: string) => !!msg && /(sources|photo_credit|updated_at|reviewer)/.test(msg) && /column|schema cache/i.test(msg);
