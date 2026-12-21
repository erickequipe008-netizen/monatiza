"use client";

import { useEffect, useState } from "react";
import { Download, FileText, PlayCircle, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { youtubeEmbedUrl } from "@/lib/youtube";
import { formatSize, KIND_TEXT, type CourseRow } from "@/lib/coursesClient";

export default function CursosPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState<{ title: string; src: string; youtube: boolean } | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("courses")
        .select("id, title, description, kind, file_path, file_size, youtube_id, created_at")
        .order("created_at", { ascending: false });
      setCourses((data as CourseRow[]) || []);
      setLoading(false);
    })();
  }, []);

  async function open(c: CourseRow) {
    setError("");
    if (c.kind === "youtube" && c.youtube_id) {
      setPlayer({ title: c.title, src: youtubeEmbedUrl(c.youtube_id), youtube: true });
      return;
    }
    setBusy(c.id);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch(`/api/cursos/${c.id}`, { headers: { Authorization: `Bearer ${session?.access_token ?? ""}` } });
      const j = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !j.url) return setError(j.error || "Não foi possível abrir agora.");
      if (c.kind === "video") setPlayer({ title: c.title, src: j.url, youtube: false });
      else window.location.assign(j.url); // PDF: o link já baixa o arquivo
    } catch {
      setError("Não foi possível abrir agora. Verifique a internet.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-10">
      <h1 className="mb-6 text-[26px] md:text-[30px] font-semibold tracking-tight">Cursos</h1>

      {error && <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-700">{error}</p>}

      {loading ? (
        <p className="text-sm text-[#8a8b91]">Carregando…</p>
      ) : courses.length === 0 ? (
        <p className="rounded-3xl bg-white p-8 text-center text-[14px] text-[#8a8b91]">Nenhum curso por enquanto.</p>
      ) : (
        <ul className="divide-y divide-black/[0.06] overflow-hidden rounded-3xl bg-white">
          {courses.map((c) => {
            const isPdf = c.kind === "pdf";
            const Icon = isPdf ? FileText : PlayCircle;
            const meta = [KIND_TEXT[c.kind] || "Arquivo", formatSize(c.file_size)].filter(Boolean).join(" · ");
            return (
              <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4f4f2] text-[#1b1b1d]">
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium leading-snug">{c.title}</p>
                  <p className="mt-0.5 text-[13px] text-[#8a8b91]">{c.description || meta}</p>
                </div>
                <button
                  onClick={() => open(c)}
                  disabled={busy === c.id}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1b1b1d] px-4 text-[13px] font-medium text-white transition hover:bg-black disabled:opacity-60"
                >
                  {busy === c.id ? <Loader2 size={14} className="animate-spin" /> : isPdf ? <Download size={14} /> : <PlayCircle size={14} />}
                  {isPdf ? "Baixar" : "Assistir"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {player && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setPlayer(null)}>
          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between gap-3 text-white">
              <p className="truncate text-[14px] font-medium">{player.title}</p>
              <button onClick={() => setPlayer(null)} aria-label="Fechar" className="rounded-full p-1.5 hover:bg-white/10">
                <X size={20} />
              </button>
            </div>
            <div className="relative w-full overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: "16/9" }}>
              {player.youtube ? (
                <iframe
                  src={player.src}
                  title={player.title}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; encrypted-media; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <video src={player.src} controls autoPlay playsInline className="absolute inset-0 h-full w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
