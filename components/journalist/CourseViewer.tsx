"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  X,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  FileText,
  PlayCircle,
  MonitorPlay,
  Lock,
  Loader2,
  Download,
  ExternalLink,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { youtubeEmbedUrl } from "@/lib/youtube";
import { formatSize, isDirectVideo, type CourseRow, type LessonRow, type ModuleRow } from "@/lib/coursesClient";

const DONE_KEY = "mz_aulas_concluidas";

async function authed(url: string, body?: unknown) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${session?.access_token ?? ""}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, json: (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: string } };
}

const localDone = (): number[] => {
  try {
    const v = JSON.parse(localStorage.getItem(DONE_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const setLocalDone = (ids: number[]) => {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify(ids));
  } catch {
    /* ignora */
  }
};

const iconOf = (k: string) => (k === "pdf" ? FileText : k === "youtube" ? MonitorPlay : PlayCircle);

type Media =
  | { type: "youtube"; src: string }
  | { type: "video"; src: string }
  | { type: "pdf"; src: string }
  | { type: "external"; src: string };

/**
 * Página do curso (estilo Hotmart): player da aula, lista de módulos e aulas,
 * "Próxima aula" e progresso (salvo na conta).
 */
export default function CourseViewer({
  course,
  onClose,
  unlockHref = "/colunistas#planos",
  unlockLabel = "Escolher um plano",
}: {
  course: Pick<CourseRow, "id" | "title">;
  onClose: () => void;
  /** para onde vai quem ainda não tem acesso */
  unlockHref?: string;
  unlockLabel?: string;
}) {
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState<LessonRow | null>(null);
  const [media, setMedia] = useState<Media | null>(null);
  const [opening, setOpening] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<number[]>([]);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  // false = banco sem a tabela de progresso: guarda no aparelho
  const [inAccount, setInAccount] = useState(false);

  const lessons = useMemo(() => modules.flatMap((m) => m.lessons), [modules]);
  const index = current ? lessons.findIndex((l) => l.id === current.id) : -1;
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const doneCount = lessons.filter((l) => done.includes(l.id)).length;
  const pct = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;

  /** Marca ou desmarca a aula, na conta (ou no aparelho, se a conta não puder guardar). */
  const setLesson = (id: number, on: boolean) => {
    if (on === done.includes(id)) return;
    setDone((prev) => (on ? [...prev, id] : prev.filter((x) => x !== id)));
    const local = () => setLocalDone(on ? Array.from(new Set([...localDone(), id])) : localDone().filter((x) => x !== id));
    if (!inAccount || id < 0) return local();
    authed("/api/cursos/progresso", { lessons: [id], done: on }).then((r) => {
      if (!r.ok) local();
    }, local);
  };
  const markDone = (id: number) => setLesson(id, true);

  const play = useCallback(
    async (l: LessonRow, unlockedNow = unlocked) => {
      setCurrent(l);
      setMedia(null);
      setErr("");
      setOpen((o) => ({ ...o, [l.module_id]: true }));
      if (!unlockedNow) return;
      setOpening(true);
      const { ok, json } = await authed(`/api/cursos/aula/${l.id}`);
      setOpening(false);
      if (!ok) return setErr(json.error || "Não foi possível abrir a aula.");
      if (json.youtube_id) return setMedia({ type: "youtube", src: youtubeEmbedUrl(String(json.youtube_id)) });
      const url = String(json.url || "");
      if (l.kind === "pdf") setMedia(json.external ? { type: "external", src: url } : { type: "pdf", src: url });
      else if (!json.external || isDirectVideo(url)) setMedia({ type: "video", src: url });
      else setMedia({ type: "external", src: url });
    },
    [unlocked]
  );

  // carrega a grade e abre a primeira aula ainda não concluída
  useEffect(() => {
    let alive = true;
    (async () => {
      let seen = localDone();
      const { ok, json } = await authed(`/api/cursos/${course.id}/aulas`);
      if (!alive) return;
      if (Array.isArray(json.done)) {
        const mine = json.done as number[];
        const here = ((json.modules as ModuleRow[]) || []).flatMap((m) => m.lessons.map((l) => l.id)).filter((id) => id > 0);
        // o que estava só neste aparelho passa para a conta
        const move = seen.filter((id) => here.includes(id));
        const add = move.filter((id) => !mine.includes(id));
        if (json.unlocked && move.length) {
          const saved = add.length ? (await authed("/api/cursos/progresso", { lessons: add, done: true })).ok : true;
          if (saved) setLocalDone(seen.filter((id) => !move.includes(id)));
          if (!alive) return;
        }
        seen = Array.from(new Set([...mine, ...seen]));
        setInAccount(true);
      }
      setDone(seen);
      setLoading(false);
      if (!ok) return setErr(json.error || "Não foi possível abrir o curso.");
      const mods = (json.modules as ModuleRow[]) || [];
      const isOpen = !!json.unlocked;
      setModules(mods);
      setUnlocked(isOpen);
      const all = mods.flatMap((m) => m.lessons);
      const first = all.find((l) => !seen.includes(l.id)) || all[0];
      if (first) play(first, isOpen);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  // trava a rolagem da página atrás
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  async function downloadPdf(l: LessonRow) {
    const { ok, json } = await authed(`/api/cursos/aula/${l.id}?download=1`);
    if (ok && json.url) window.location.assign(String(json.url));
    else setErr(json.error || "Não foi possível baixar.");
  }

  const isDone = current ? done.includes(current.id) : false;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#111113] text-white">
      {/* Barra superior */}
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3 md:px-6">
        <button onClick={onClose} aria-label="Fechar curso" className="rounded-full p-1.5 hover:bg-white/10">
          <X size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{course.title}</p>
          {lessons.length > 0 && (
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1 w-28 overflow-hidden rounded-full bg-white/15 md:w-48">
                <div className="h-full rounded-full bg-[var(--curso-ok,#7fd8c4)] transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-[11.5px] text-white/55">
                {doneCount}/{lessons.length} aulas
              </span>
            </div>
          )}
        </div>
      </header>

      {loading ? (
        <div className="flex flex-1 items-center justify-center text-white/50">
          <Loader2 className="animate-spin" />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {/* Aula atual */}
          <main className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div className="relative w-full bg-black" style={{ aspectRatio: media?.type === "pdf" ? undefined : "16/9" }}>
              {!unlocked ? (
                <div className="flex aspect-video flex-col items-center justify-center gap-3 px-6 text-center">
                  <Lock size={30} className="text-white/60" />
                  <a href={unlockHref} className="rounded-md bg-white px-5 py-2.5 text-[14px] font-semibold text-black">
                    {unlockLabel}
                  </a>
                </div>
              ) : opening ? (
                <div className="flex aspect-video items-center justify-center text-white/50">
                  <Loader2 className="animate-spin" />
                </div>
              ) : media?.type === "youtube" ? (
                <iframe
                  src={media.src}
                  title={current?.title}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; encrypted-media; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : media?.type === "video" ? (
                <video
                  key={media.src}
                  src={media.src}
                  controls
                  autoPlay
                  playsInline
                  onEnded={() => current && markDone(current.id)}
                  className="absolute inset-0 h-full w-full"
                />
              ) : media?.type === "pdf" ? (
                <iframe src={media.src} title={current?.title} className="h-[70vh] w-full bg-white lg:h-[calc(100vh-180px)]" />
              ) : media?.type === "external" ? (
                <div className="flex aspect-video flex-col items-center justify-center gap-3 px-6 text-center">
                  <ExternalLink size={28} className="text-white/60" />
                  <a
                    href={media.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => current && markDone(current.id)}
                    className="rounded-md bg-white px-5 py-2.5 text-[14px] font-semibold text-black"
                  >
                    Abrir aula
                  </a>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center px-6 text-center text-[14px] text-white/60">
                  {err}
                </div>
              )}
            </div>

            {current && (
              <div className="px-4 py-4 md:px-6">
                <p className="text-[12px] text-white/50">
                  Aula {index + 1} de {lessons.length}
                </p>
                <h2 className="mt-0.5 text-[19px] font-bold leading-snug md:text-[22px]">{current.title}</h2>
                {current.description && <p className="mt-2 text-[14px] leading-relaxed text-white/75">{current.description}</p>}
                {err && media && <p className="mt-2 text-[13px] text-red-300">{err}</p>}

                {unlocked && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        setLesson(current.id, !isDone);
                      }}
                      className={`inline-flex h-10 items-center gap-2 rounded-md px-4 text-[14px] font-semibold transition ${
                        isDone ? "bg-[var(--curso-ok,#7fd8c4)] text-[#0b0b0c]" : "bg-white/10 text-white hover:bg-white/15"
                      }`}
                    >
                      <CheckCircle2 size={17} /> {isDone ? "Concluída" : "Marcar como concluída"}
                    </button>
                    {current.kind === "pdf" && media?.type === "pdf" && (
                      <button
                        onClick={() => downloadPdf(current)}
                        className="inline-flex h-10 items-center gap-2 rounded-md bg-white/10 px-4 text-[14px] font-semibold hover:bg-white/15"
                      >
                        <Download size={16} /> Baixar PDF
                      </button>
                    )}
                    {next && (
                      <button
                        onClick={() => {
                          markDone(current.id);
                          play(next);
                        }}
                        className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-[14px] font-semibold text-black hover:bg-white/85"
                      >
                        Próxima aula <ChevronRight size={17} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </main>

          {/* Módulos e aulas */}
          <aside className="border-t border-white/10 lg:w-[380px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
            {modules.map((m, mi) => {
              const isOpen = open[m.id] ?? mi === 0;
              const mDone = m.lessons.filter((l) => done.includes(l.id)).length;
              return (
                <section key={m.id} className="border-b border-white/10">
                  <button
                    onClick={() => setOpen((o) => ({ ...o, [m.id]: !isOpen }))}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-white/[0.04] md:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">Módulo {mi + 1}</p>
                      <p className="truncate text-[15px] font-semibold">{m.title}</p>
                    </div>
                    <span className="shrink-0 text-[12px] text-white/45">
                      {mDone}/{m.lessons.length}
                    </span>
                    <ChevronDown size={18} className={`shrink-0 text-white/50 transition ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <ul className="pb-2">
                      {m.lessons.map((l) => {
                        const active = current?.id === l.id;
                        const Icon = iconOf(l.kind);
                        const ok = done.includes(l.id);
                        return (
                          <li key={l.id}>
                            <button
                              onClick={() => {
                                play(l);
                                if (window.innerWidth < 1024) window.scrollTo({ top: 0 });
                                document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition md:px-5 ${
                                active ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                              }`}
                            >
                              {!unlocked ? (
                                <Lock size={16} className="shrink-0 text-white/35" />
                              ) : ok ? (
                                <CheckCircle2 size={17} className="shrink-0 text-[var(--curso-ok,#7fd8c4)]" />
                              ) : (
                                <Circle size={17} className="shrink-0 text-white/30" />
                              )}
                              <span className="min-w-0 flex-1">
                                <span className={`block truncate text-[14px] ${active ? "font-semibold text-white" : "text-white/85"}`}>
                                  {l.title}
                                </span>
                                <span className="flex items-center gap-1 text-[11.5px] text-white/45">
                                  <Icon size={12} /> {l.kind === "pdf" ? "PDF" : "Vídeo"}
                                  {l.file_size ? ` · ${formatSize(l.file_size)}` : ""}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </aside>
        </div>
      )}
    </div>
  );
}
