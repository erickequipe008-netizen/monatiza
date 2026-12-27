"use client";

import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export type Json = Record<string, unknown> & { error?: string };

/** Chamada autenticada do painel admin. */
export async function adminApi<T = Json>(url: string, body?: unknown): Promise<{ ok: boolean; json: T & { error?: string } }> {
  const { data } = await supabase.auth.getSession();
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { ok: res.ok, json: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, json: { error: "Sem conexão. Tente de novo." } as T & { error?: string } };
  }
}
export const escolaApi = <T = Json,>(body: unknown) => adminApi<T>("/api/admin/escola", body);

/** Envia um arquivo direto do navegador para o armazenamento (arquivo: privado; capa: público). */
export async function uploadFile(file: File, target: "file" | "cover") {
  const up = await adminApi<{ bucket: string; path: string; token: string; publicUrl: string | null }>("/api/admin/cursos", { action: "upload-url", filename: file.name, target });
  if (!up.ok) throw new Error(up.json.error || "Não foi possível preparar o envio.");
  const { error } = await supabase.storage.from(up.json.bucket).uploadToSignedUrl(up.json.path, up.json.token, file, { contentType: file.type || undefined });
  if (error) throw new Error("Falha no envio: " + error.message);
  return { path: up.json.path, publicUrl: up.json.publicUrl };
}

export const box = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-[13px] text-black outline-none focus:border-black";
export const card = "rounded-2xl border border-gray-100 bg-white p-5";
export const quietBtn = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-gray-700 hover:border-gray-400 disabled:opacity-40";

export function Btn({ busy, children, ...p }: { busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} disabled={busy || p.disabled} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0b0b0c] px-4 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-40">
      {busy && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export const Label = ({ t, children, className = "" }: { t: string; children: React.ReactNode; className?: string }) => (
  <label className={`block text-[12px] font-semibold text-gray-500 ${className}`}>
    {t}
    <span className="mt-1 block">{children}</span>
  </label>
);

export const Check = ({ t, on, set }: { t: string; on: boolean; set: (v: boolean) => void }) => (
  <label className="flex items-center gap-2 text-[13px] text-gray-700">
    <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} /> {t}
  </label>
);

export function Tabs<T extends string>({ items, value, set }: { items: readonly (readonly [T, string])[]; value: T; set: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-gray-200 [scrollbar-width:none]">
      {items.map(([k, t]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => set(k)} className={`shrink-0 border-b-2 px-3 py-2.5 text-[13px] font-semibold ${value === k ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}>
          {t}
        </button>
      ))}
    </div>
  );
}

export const Err = ({ children }: { children: React.ReactNode }) => (children ? <div role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-700">{children}</div> : null);
