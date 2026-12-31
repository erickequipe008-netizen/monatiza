"use client";

import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { PHOTO_BUCKET, PHOTO_MAX, PHOTO_MAX_BYTES, photoType } from "@/lib/magazinePhotos";

type Photo = { id: number; name: string; url: string; state: "sending" | "sent" | "error"; error?: string };

/** Envio das fotos da capa. Cada foto sobe assim que é escolhida. */
export default function PhotoUpload({ token, onBusy }: { token: string; onBusy: (busy: boolean) => void }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const next = useRef(0);
  const running = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  const patch = (id: number, p: Partial<Photo>) => setPhotos((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)));

  async function send(id: number, file: File) {
    try {
      const type = photoType(file);
      if (file.size > PHOTO_MAX_BYTES) throw new Error("A foto passa de 25 MB.");
      const res = await fetch("/api/revista/foto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, type }),
      });
      const json = (await res.json()) as { path?: string; token?: string; error?: string };
      if (!json.path || !json.token) throw new Error(json.error || "Não foi possível enviar.");
      const { error } = await supabase.storage.from(PHOTO_BUCKET).uploadToSignedUrl(json.path, json.token, file, { contentType: type });
      if (error) throw new Error("O envio falhou. Tente de novo.");
      patch(id, { state: "sent" });
    } catch (e) {
      patch(id, { state: "error", error: e instanceof TypeError ? "Sem conexão. Tente de novo." : (e as Error).message });
    }
  }

  async function add(files: File[]) {
    const room = PHOTO_MAX - photos.filter((p) => p.state !== "error").length;
    const batch = files.slice(0, room).map((file) => ({ file, id: next.current++ }));
    if (!batch.length) return;
    setPhotos((all) => [
      ...all.filter((p) => p.state !== "error"),
      ...batch.map(({ file, id }) => ({ id, name: file.name, url: URL.createObjectURL(file), state: "sending" as const })),
    ]);
    running.current++;
    onBusy(true);
    for (const { file, id } of batch) await send(id, file); // uma por vez: o limite por pedido é contado no servidor
    if (--running.current === 0) onBusy(false);
  }

  const full = photos.filter((p) => p.state !== "error").length >= PHOTO_MAX;

  return (
    <div>
      <p className="text-white/50 text-sm leading-relaxed mb-4">
        Envie de 1 a {PHOTO_MAX} fotos, de preferência na vertical, com boa luz e o arquivo original. Aceita JPG, PNG, WEBP ou HEIC de até 25 MB.
      </p>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4" aria-live="polite">
          {photos.map((p) => (
            <li key={p.id} className="rounded-xl border border-white/10 bg-[#111111] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- prévia local do arquivo */}
              <img src={p.url} alt={p.name} className="w-full aspect-[3/4] object-cover text-white/50 text-xs" />
              <p className={`px-3 py-2 text-xs ${p.state === "error" ? "text-red-300" : p.state === "sent" ? "text-[#d4af37]" : "text-white/60"}`}>
                {p.state === "sending" ? "Enviando…" : p.state === "sent" ? "Enviada" : p.error}
              </p>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="w-full rounded-xl border border-dashed border-[#d4af37]/60 bg-[#d4af37]/5 hover:bg-[#d4af37]/10 text-[#d4af37] font-semibold py-6 transition-colors"
        >
          {photos.length ? "Adicionar outra foto" : "Escolher fotos"}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        multiple
        hidden
        aria-label="Fotos para a capa"
        onChange={(e) => {
          void add([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
