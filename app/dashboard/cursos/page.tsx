"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Play, PlayCircle, Loader2, X, Info, Check, GraduationCap, Lock } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { youtubeEmbedUrl, youtubeThumb } from "@/lib/youtube";
import { formatSize, isDirectVideo, type CourseRow } from "@/lib/coursesClient";
import CourseViewer from "@/components/journalist/CourseViewer";

/* Capas geradas (sem precisar enviar imagem): degradê + título */
const PALETTES = [
  ["#e0263b", "#7a0f1c"],
  ["#f0a43c", "#b4441d"],
  ["#3b5bdb", "#141a4d"],
  ["#0f9d8a", "#0b3d3a"],
  ["#8e44ad", "#2c0f3d"],
  ["#d6336c", "#3d0f24"],
];
const palette = (id: number) => PALETTES[id % PALETTES.length];

const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 1000 * 60 * 60 * 24 * 14;
/** Curso completo (módulos e aulas). */
const isFull = (c: CourseRow) => (c.lessons_count ?? 0) > 0;
const typeLabel = (c: CourseRow) =>
  isFull(c)
    ? `Curso · ${c.lessons_count} aula${c.lessons_count === 1 ? "" : "s"}`
    : c.kind === "pdf"
      ? "Apostila em PDF"
      : c.kind === "youtube"
        ? "Videoaula"
        : "Vídeo";
const actionLabel = (c: CourseRow) => (isFull(c) ? "Começar curso" : c.kind === "pdf" ? "Baixar" : "Assistir");
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const seenKey = "mz_cursos_abertos";

/** Arte do curso: miniatura do YouTube ou capa gerada. */
function Poster({ c, big = false }: { c: CourseRow; big?: boolean }) {
  const [a, b] = palette(c.id);
  const [thumbFailed, setThumbFailed] = useState(false);
  const art = c.cover_url || (c.kind === "youtube" && c.youtube_id ? youtubeThumb(c.youtube_id) : null);
  if (art && !thumbFailed) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          onError={() => setThumbFailed(true)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      </>
    );
  }
  const Icon = c.kind === "pdf" ? FileText : PlayCircle;
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(140deg, ${a} 0%, ${b} 100%)` }}>
      <Icon
        className="absolute -right-[12%] -top-[8%] text-white/10"
        style={{ width: big ? "60%" : "78%", height: big ? "60%" : "78%" }}
        strokeWidth={1.2}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
    </div>
  );
}

export default function CursosPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<CourseRow | null>(null);
  const [player, setPlayer] = useState<{ title: string; src: string; youtube: boolean } | null>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [viewer, setViewer] = useState<CourseRow | null>(null);
  // cursos liberados só com plano de colunista ativo (o servidor decide)
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setOpened(JSON.parse(localStorage.getItem(seenKey) || "[]"));
      } catch {
        /* ignora */
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch("/api/cursos", { headers: { Authorization: `Bearer ${session?.access_token ?? ""}` } });
      const j = (await res.json().catch(() => ({}))) as { courses?: CourseRow[]; unlocked?: boolean };
      setCourses(j.courses || []);
      setUnlocked(!!j.unlocked);
      setLoading(false);
    })();
  }, []);

  const rows = useMemo(
    () =>
      [
        { title: "Novidades", items: courses },
        { title: "Cursos completos", items: courses.filter(isFull) },
        { title: "Para ler", items: courses.filter((c) => !isFull(c) && c.kind === "pdf") },
        { title: "Para assistir", items: courses.filter((c) => !isFull(c) && c.kind !== "pdf") },
      ].filter((r) => r.items.length > 0 && !(r.title !== "Novidades" && r.items.length === courses.length)),
    [courses]
  );

  function markOpened(id: number) {
    const next = Array.from(new Set([...opened, id]));
    setOpened(next);
    localStorage.setItem(seenKey, JSON.stringify(next));
  }

  async function open(c: CourseRow) {
    setError("");
    // curso completo: abre a página do curso (sem plano, mostra as aulas travadas)
    if (isFull(c)) {
      setDetail(null);
      if (unlocked) markOpened(c.id);
      setViewer(c);
      return;
    }
    if (!unlocked) {
      window.location.assign("/colunistas#planos");
      return;
    }
    markOpened(c.id);
    if (c.kind === "youtube" && c.youtube_id) {
      setDetail(null);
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
      setDetail(null);
      const external = /^https?:\/\//i.test(c.file_path || "");
      if (c.kind === "video" && (!external || isDirectVideo(j.url))) setPlayer({ title: c.title, src: j.url, youtube: false });
      else if (external) window.open(j.url, "_blank", "noopener"); // link de fora (PDF, Vimeo, Drive…)
      else window.location.assign(j.url); // PDF enviado: o link já baixa
    } catch {
      setError("Não foi possível abrir agora. Verifique a internet.");
    } finally {
      setBusy(null);
    }
  }

  const hero = courses[0];

  const actionButton = (c: CourseRow, wide = false) =>
    !unlocked ? (
      <button
        onClick={() => open(c)}
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#E0263B] px-6 text-[15px] font-semibold text-white transition hover:bg-[#c81f33] ${
          wide ? "w-full sm:w-auto" : ""
        }`}
      >
        <Lock size={17} /> {isFull(c) ? "Ver aulas" : "Assine um plano para liberar"}
      </button>
    ) : (
    <button
      onClick={() => open(c)}
      disabled={busy === c.id}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-md bg-white px-6 text-[15px] font-semibold text-black transition hover:bg-white/85 disabled:opacity-60 ${
        wide ? "w-full sm:w-auto" : ""
      }`}
    >
      {busy === c.id ? (
        <Loader2 size={18} className="animate-spin" />
      ) : c.kind === "pdf" && !isFull(c) ? (
        <Download size={18} />
      ) : (
        <Play size={18} fill="currentColor" />
      )}
      {actionLabel(c)}
    </button>
  );

  return (
    <div className="-mb-24 min-h-[calc(100vh-4rem)] bg-[#111113] pb-40 text-white sm:mb-0 sm:pb-16">
      {loading ? (
        <div className="flex h-[60vh] items-center justify-center text-white/50">
          <Loader2 className="animate-spin" />
        </div>
      ) : courses.length === 0 ? (
        <div className="mx-auto flex h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
          <GraduationCap size={40} className="text-white/30" />
          <p className="mt-4 text-[18px] font-semibold">Os cursos chegam em breve</p>
          <p className="mt-1 text-[14px] text-white/55">Quando a Redação publicar um material, ele aparece aqui e você recebe um aviso.</p>
        </div>
      ) : (
        <>
          {/* DESTAQUE */}
          {hero && (
            <section className="relative overflow-hidden">
              <div className="absolute inset-0">
                <Poster c={hero} big />
                <div className="absolute inset-0 bg-gradient-to-r from-[#111113] via-[#111113]/70 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#111113] to-transparent" />
              </div>
              <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-16 md:px-6 md:pb-20 md:pt-24">
                <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.22em] text-white/70">
                  <span className="h-3.5 w-1 rounded-full bg-[#E0263B]" /> Cursos Monatiza
                </p>
                <h1 className="mt-3 max-w-2xl text-[30px] font-bold leading-[1.08] tracking-tight md:text-[48px]">{hero.title}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-white/70">
                  {isNew(hero.created_at) && <span className="rounded bg-[#E0263B] px-1.5 py-0.5 text-[11px] font-bold text-white">NOVO</span>}
                  <span>{typeLabel(hero)}</span>
                  {hero.file_size ? <span>· {formatSize(hero.file_size)}</span> : null}
                  <span>· {dateLabel(hero.created_at)}</span>
                </div>
                {hero.description && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/80 md:text-[17px]">{hero.description}</p>}
                <div className="mt-6 flex flex-wrap gap-3">
                  {actionButton(hero)}
                  <button
                    onClick={() => setDetail(hero)}
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-white/20 px-5 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-white/30"
                  >
                    <Info size={18} /> Mais informações
                  </button>
                </div>
              </div>
            </section>
          )}

          {!unlocked && (
            <div className="mx-auto mb-2 max-w-6xl px-4 md:px-6">
              <a
                href="/colunistas#planos"
                className="flex items-center gap-3 rounded-md bg-white/[0.08] px-4 py-3 text-[14px] text-white/85 transition hover:bg-white/[0.12]"
              >
                <Lock size={17} className="shrink-0 text-[#E0263B]" />
                <span>
                  Os cursos são liberados para colunistas com plano ativo. <b className="text-white">Escolher um plano →</b>
                </span>
              </a>
            </div>
          )}

          {error && (
            <p className="mx-auto mb-4 max-w-6xl px-4 md:px-6">
              <span className="block rounded-md bg-red-500/15 px-4 py-3 text-[14px] text-red-200">{error}</span>
            </p>
          )}

          {/* FILEIRAS */}
          <div className="space-y-6">
            {rows.map((row) => (
              <section key={row.title}>
                <h2 className="mx-auto mb-1 max-w-6xl px-4 text-[17px] font-semibold md:px-6 md:text-[20px]">{row.title}</h2>
                <div className="mx-auto max-w-6xl">
                  <div
                    className="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-3 md:scroll-px-6 md:gap-4 md:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    style={{ WebkitOverflowScrolling: "touch" }}
                  >
                    {row.items.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setDetail(c)}
                        className="group relative aspect-square w-[150px] shrink-0 snap-start overflow-hidden rounded-md text-left outline-none ring-white/80 transition duration-300 focus-visible:ring-2 sm:w-[190px] md:w-[220px] md:hover:z-10 md:hover:scale-[1.04]"
                        aria-label={`${c.title} — ${typeLabel(c)}`}
                      >
                        <Poster c={c} />
                        <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                          {isNew(c.created_at) && <span className="rounded bg-[#E0263B] px-1.5 py-0.5 text-[10px] font-bold">NOVO</span>}
                          {opened.includes(c.id) && (
                            <span className="flex items-center gap-0.5 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-medium text-white/85">
                              <Check size={10} /> Visto
                            </span>
                          )}
                        </span>
                        <span className="absolute inset-x-0 bottom-0 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/65">{typeLabel(c)}</span>
                          <span className="mt-0.5 line-clamp-3 block text-[14px] font-bold leading-tight md:text-[15px]">{c.title}</span>
                        </span>
                        {unlocked ? (
                          <span className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-black opacity-0 transition group-hover:opacity-100">
                            {c.kind === "pdf" && !isFull(c) ? <Download size={15} /> : <Play size={15} fill="currentColor" />}
                          </span>
                        ) : (
                          <span className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white">
                            <Lock size={14} />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      {/* DETALHES */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-6" onClick={() => setDetail(null)}>
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-t-2xl bg-[#1b1b1e] text-white sm:rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/8] w-full">
              <Poster c={detail} big />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1b1b1e] to-transparent" />
              <button
                onClick={() => setDetail(null)}
                aria-label="Fechar"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 hover:bg-black/80"
              >
                <X size={18} />
              </button>
              <h3 className="absolute inset-x-0 bottom-0 px-6 pb-2 text-[24px] font-bold leading-tight md:text-[30px]">{detail.title}</h3>
            </div>
            <div className="px-6 pb-7 pt-3">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-white/65">
                {isNew(detail.created_at) && <span className="rounded bg-[#E0263B] px-1.5 py-0.5 text-[11px] font-bold text-white">NOVO</span>}
                <span>{typeLabel(detail)}</span>
                {detail.file_size ? <span>· {formatSize(detail.file_size)}</span> : null}
                <span>· Publicado em {dateLabel(detail.created_at)}</span>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-white/85">
                {detail.description ||
                  (isFull(detail)
                    ? "Curso completo da Redação Monatiza, com aulas em vídeo e materiais em PDF."
                    : detail.kind === "pdf"
                    ? "Material de estudo da Redação Monatiza. Baixe o PDF e consulte sempre que for escrever."
                    : "Aula em vídeo da Redação Monatiza. Assista quando quiser, quantas vezes precisar.")}
              </p>
              <p className="mt-3 text-[13px] text-white/45">
                {!unlocked
                  ? "Disponível para colunistas com plano ativo."
                  : isFull(detail)
                    ? "As aulas abrem aqui mesmo, na ordem dos módulos. Seu progresso fica salvo."
                    : detail.kind === "pdf"
                    ? "O arquivo é baixado no seu aparelho."
                    : "O vídeo abre aqui mesmo, em tela cheia se preferir."}
              </p>
              <div className="mt-6">
                {actionButton(detail, true)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CURSO COMPLETO */}
      {viewer && <CourseViewer course={viewer} onClose={() => setViewer(null)} />}

      {/* PLAYER */}
      {player && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4" onClick={() => setPlayer(null)}>
          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="truncate text-[14px] font-medium">{player.title}</p>
              <button onClick={() => setPlayer(null)} aria-label="Fechar" className="rounded-full p-1.5 hover:bg-white/10">
                <X size={20} />
              </button>
            </div>
            <div className="relative w-full overflow-hidden rounded-lg bg-black" style={{ aspectRatio: "16/9" }}>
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
    </div>
  );
}
