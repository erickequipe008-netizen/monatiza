"use client";

import { parseYouTubeId, youtubeThumb, type VideoPos } from "@/lib/youtube";

/**
 * Campo "Vídeo do YouTube" dos editores de matéria.
 * Aceita o link do vídeo, o código de incorporação (<iframe>) ou só o ID.
 */
export default function YouTubeField({
  value,
  onChange,
  pos,
  onPosChange,
}: {
  value: string;
  onChange: (v: string) => void;
  pos: VideoPos;
  onPosChange: (p: VideoPos) => void;
}) {
  const id = parseYouTubeId(value);
  const invalid = !!value.trim() && !id;

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="youtube" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
          Link ou código do YouTube
        </label>
        <input
          id="youtube"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=…  ou  <iframe …>"
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0b0b0c] outline-none transition focus:border-[#0b0b0c] ${
            invalid ? "border-red-300" : "border-[#e5e5e5]"
          }`}
        />
        <p className={`mt-1.5 text-[12px] ${invalid ? "text-red-500" : "text-zinc-400"}`}>
          {invalid
            ? "Não reconheci esse vídeo. Cole o link do YouTube (watch, youtu.be, shorts) ou o código <iframe>."
            : "Opcional. O vídeo entra incorporado no texto da matéria; a foto de capa continua normal no topo."}
        </p>
      </div>

      {id && (
        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">Onde o vídeo aparece</span>
          <div className="inline-flex rounded-xl border border-[#e5e5e5] bg-[#fafafa] p-1">
            {(["meio", "final"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPosChange(p)}
                className={`rounded-lg px-4 py-1.5 text-[13px] font-semibold transition ${
                  pos === p ? "bg-white text-[#0b0b0c] shadow-sm" : "text-zinc-500 hover:text-[#0b0b0c]"
                }`}
              >
                {p === "meio" ? "No meio da matéria" : "No final da matéria"}
              </button>
            ))}
          </div>
        </div>
      )}

      {id && (
        <div className="flex items-center gap-3 rounded-xl border border-[#e5e5e5] bg-[#fafafa] p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={youtubeThumb(id)} alt="Miniatura do vídeo" className="h-16 w-28 shrink-0 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#0b0b0c]">Vídeo reconhecido</p>
            <p className="truncate text-[12px] text-zinc-500">ID: {id}</p>
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-lg px-3 py-1.5 text-[12px] font-semibold text-zinc-500 transition hover:bg-white hover:text-[#E0263B]"
          >
            Remover
          </button>
        </div>
      )}
    </div>
  );
}

/** Campo "Crédito da imagem" (aparece pequeno embaixo da foto de capa). */
export function CreditField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="credito" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
        Legenda / crédito da imagem
      </label>
      <input
        id="credito"
        value={value}
        maxLength={160}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ex.: Audo Faleiro — Foto: Vinícius Toledo / FPA"
        className="w-full rounded-xl border border-[#e5e5e5] bg-white px-3.5 py-2.5 text-sm text-[#0b0b0c] outline-none transition focus:border-[#0b0b0c]"
      />
      <p className="mt-1.5 text-[12px] text-zinc-400">Opcional. Aparece pequeno, embaixo da foto de capa.</p>
    </div>
  );
}
