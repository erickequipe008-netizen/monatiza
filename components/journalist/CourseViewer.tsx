"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Award, AudioLines, CheckCircle2, ChevronDown, ChevronRight, Circle, ClipboardCheck, Download, ExternalLink, FileText, Link2, Loader2, Lock, MonitorPlay, PlayCircle, Text, X } from "lucide-react";
import QuizPlayer, { type AttemptView, type QuizView } from "@/components/journalist/QuizPlayer";
import { supabase } from "@/lib/supabase/client";
import { youtubeEmbedUrl } from "@/lib/youtube";
import { formatSize, isDirectVideo, type CourseRow } from "@/lib/coursesClient";
import type { Lesson, Material, Module, Progress } from "@/lib/lmsCore";

const DONE_KEY = "mz_aulas_concluidas";
const ICONS: Record<string, typeof FileText> = { pdf: FileText, youtube: MonitorPlay, audio: AudioLines, texto: Text };
const KIND: Record<string, string> = { pdf: "PDF", audio: "Áudio", texto: "Texto" };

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

type Media = { type: "youtube" | "video" | "audio" | "pdf" | "external"; src: string };
type Tree = {
  course: { title: string; certificate: boolean };
  modules: Module[];
  materials: Material[];
  quizzes: QuizView[];
  progress: Progress;
  unlocked: boolean;
  done: number[] | null;
  last: number | null;
  completed_at: string | null;
  certificate: string | null;
};
type Pick_ = { type: "aula" | "avaliacao"; id: number } | { type: "fim" } | null;

/**
 * Sala de aula: conteúdo, módulos, materiais, avaliações, progresso e conclusão.
 * Usada pelo aluno, pelo colunista e na prévia do admin.
 */
export default function CourseViewer({
  course,
  onClose,
  unlockHref = "/colunistas#planos",
  unlockLabel = "Escolher um plano",
  preview = false,
  studentName = "",
  startLesson,
}: {
  course: Pick<CourseRow, "id" | "title">;
  onClose: () => void;
  /** para onde vai quem ainda não tem acesso */
  unlockHref?: string;
  unlockLabel?: string;
  preview?: boolean;
  studentName?: string;
  /** abre direto nesta aula */
  startLesson?: number;
}) {
  const [t, setT] = useState<Tree | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [prog, setProg] = useState<Progress | null>(null);
  const [cur, setCur] = useState<Pick_>(null);
  const [media, setMedia] = useState<Media | null>(null);
  const [opening, setOpening] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const top = useRef<HTMLElement>(null);
  const asked = useRef(0);

  const authed = useCallback(
    async (url: string, body?: unknown) => {
      const { data } = await supabase.auth.getSession();
      const full = preview ? `${url}${url.includes("?") ? "&" : "?"}previa=1` : url;
      try {
        const res = await fetch(full, {
          method: body ? "POST" : "GET",
          headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, ...(body ? { "Content-Type": "application/json" } : {}) },
          body: body ? JSON.stringify(body) : undefined,
        });
        return { ok: res.ok, json: (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: string } };
      } catch {
        return { ok: false, json: { error: "Sem conexão. Tente de novo." } as Record<string, unknown> & { error?: string } };
      }
    },
    [preview]
  );

  const unlocked = !!t?.unlocked;
  const modules = useMemo(() => t?.modules ?? [], [t]);
  const lessons = useMemo(() => modules.flatMap((m) => m.lessons), [modules]);
  const lesson = cur?.type === "aula" ? lessons.find((l) => l.id === cur.id) : undefined;
  const quiz = cur?.type === "avaliacao" ? t?.quizzes.find((q) => q.id === cur.id) : undefined;
  const passed = (q: QuizView) => q.attempts.some((a) => a.passed);
  const locked = (m: Module) => !unlocked || (!preview && !!prog?.modules[m.id]?.locked);
  // caminho do curso na ordem: aulas do módulo, avaliação do módulo, avaliação final
  const path = useMemo(
    () => [
      ...modules.flatMap((m) => [...m.lessons.map((l) => ({ type: "aula" as const, id: l.id })), ...(t?.quizzes ?? []).filter((q) => q.module_id === m.id).map((q) => ({ type: "avaliacao" as const, id: q.id }))]),
      ...(t?.quizzes ?? []).filter((q) => q.module_id === null).map((q) => ({ type: "avaliacao" as const, id: q.id })),
    ],
    [modules, t]
  );
  const at = cur && cur.type !== "fim" ? path.findIndex((p) => p.type === cur.type && p.id === cur.id) : -1;
  const next = at >= 0 ? path[at + 1] : undefined;

  const go = useCallback(
    async (p: NonNullable<Pick_>, tree = t) => {
      setCur(p);
      setMedia(null);
      setErr("");
      setOpening(false);
      top.current?.scrollTo({ top: 0 });
      const n = ++asked.current;
      if (p.type !== "aula" || !tree?.unlocked) return;
      const l = tree.modules.flatMap((m) => m.lessons).find((x) => x.id === p.id);
      if (!l) return;
      setOpen((o) => ({ ...o, [l.module_id]: true }));
      setOpening(true);
      const { ok, json } = await authed(`/api/cursos/aula/${l.id}`);
      if (n !== asked.current) return; // já trocou de aula
      setOpening(false);
      if (!ok) return setErr(json.error || "Não foi possível abrir a aula.");
      if (json.text) return;
      if (json.youtube_id) return setMedia({ type: "youtube", src: youtubeEmbedUrl(String(json.youtube_id)) });
      const src = String(json.url || "");
      if (l.kind === "pdf") setMedia({ type: json.external ? "external" : "pdf", src });
      else if (l.kind === "audio") setMedia({ type: "audio", src });
      else setMedia({ type: !json.external || isDirectVideo(src) ? "video" : "external", src });
    },
    [t, authed]
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      const { ok, json } = await authed(`/api/cursos/${course.id}/aulas`);
      if (!alive) return;
      if (!ok) return setErr(json.error || "Não foi possível abrir o curso.");
      const tree = json as unknown as Tree;
      const all = tree.modules.flatMap((m) => m.lessons);
      const here = localDone();
      let seen = here;
      let p = tree.progress;
      if (tree.done) {
        seen = tree.done;
        // o que estava só neste aparelho passa para a conta
        const move = here.filter((id) => id > 0 && all.some((l) => l.id === id));
        const add = move.filter((id) => !seen.includes(id));
        if (tree.unlocked && !preview && move.length) {
          const r = add.length ? await authed("/api/cursos/progresso", { course_id: course.id, lessons: add, done: true }) : null;
          if (!r || r.ok) setLocalDone(here.filter((id) => !move.includes(id)));
          if (r?.ok) p = r.json.progress as Progress;
          if (!alive) return;
        }
        seen = Array.from(new Set([...seen, ...here]));
      }
      setT(tree);
      setDone(seen);
      setProg(p);
      // de onde parou: a última aula aberta, se não terminou; senão, a próxima da sequência
      const id = (tree.last && !seen.includes(tree.last) && all.some((l) => l.id === tree.last) ? tree.last : null) ?? p.nextLesson ?? all[0]?.id;
      if (startLesson && all.some((l) => l.id === startLesson)) go({ type: "aula", id: startLesson }, tree);
      else if (p.complete && !preview) setCur({ type: "fim" });
      else if (id) go({ type: "aula", id }, tree);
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

  /** Conclusão registrada: guarda a data para mostrar o fim do curso. */
  const applyProgress = (p?: Progress) => {
    if (!p) return;
    const just = p.complete && !prog?.complete;
    setProg(p);
    if (just) {
      setT((x) => x && { ...x, completed_at: x.completed_at ?? new Date().toISOString() });
      asked.current++;
      setCur({ type: "fim" });
    }
  };

  /** Marca ou desmarca a aula, na conta (ou no aparelho, se a conta não puder guardar). */
  const mark = async (id: number, on: boolean) => {
    if (preview || on === done.includes(id)) return true;
    setDone((d) => (on ? [...d, id] : d.filter((x) => x !== id)));
    if (!t?.done || id < 0) {
      setLocalDone(on ? Array.from(new Set([...localDone(), id])) : localDone().filter((x) => x !== id));
      return true;
    }
    const r = await authed("/api/cursos/progresso", { course_id: course.id, lessons: [id], done: on });
    if (r.ok) applyProgress(r.json.progress as Progress);
    else {
      setDone((d) => (on ? d.filter((x) => x !== id) : [...d, id]));
      setErr(r.json.error || "Não foi possível salvar o progresso.");
    }
    return r.ok;
  };

  const file = async (url: string) => {
    const { ok, json } = await authed(url);
    if (!ok || !json.url) return setErr(json.error || "Não foi possível baixar.");
    if (json.external) window.open(String(json.url), "_blank", "noopener");
    else window.location.assign(String(json.url));
  };

  const materials = (id: number, col: "lesson_id" | "module_id") => (t?.materials ?? []).filter((m) => m[col] === id);
  const isDone = lesson ? done.includes(lesson.id) : false;
  const pill = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-medium transition-colors";
  const legacy = modules.length === 1 && modules[0].id < 0;
  const pct = legacy ? (done.includes(modules[0].lessons[0].id) ? 100 : 0) : prog?.pct ?? 0;
  const modOf = lesson && modules.find((m) => m.id === lesson.module_id);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#131314] text-white">
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3 md:px-6">
        <button onClick={onClose} aria-label="Fechar curso" className="rounded-full p-2 hover:bg-white/10"><X size={20} /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{t?.course.title ?? course.title}{preview && <span className="font-normal text-white/60"> (prévia)</span>}</p>
          {t && (
            <div className="mt-1.5 flex items-center gap-2.5">
              <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do curso" className="h-1 w-28 overflow-hidden rounded-full bg-white/15 md:w-48">
                <div className="h-full rounded-full bg-[var(--curso-ok,#fff)] transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-[12px] text-white/60">{pct}%</span>
            </div>
          )}
        </div>
      </header>

      {!t ? (
        <div className="flex flex-1 items-center justify-center px-6 text-center text-white/60">{err || <Loader2 className="animate-spin" />}</div>
      ) : (
        <div ref={top as React.RefObject<HTMLDivElement>} className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          <main className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {!unlocked ? (
              <div className="flex aspect-video flex-col items-center justify-center gap-4 bg-black px-6 text-center">
                <Lock size={30} className="text-white/60" />
                <a href={unlockHref} className={`${pill} bg-white text-black`}>{unlockLabel}</a>
              </div>
            ) : cur?.type === "fim" ? (
              <Finish t={t} courseId={course.id} name={studentName} authed={authed} onIssued={(code) => setT({ ...t, certificate: code })} />
            ) : quiz ? (
              <QuizPlayer
                key={quiz.id}
                quiz={quiz}
                authed={authed}
                onDone={(a: AttemptView, p) => {
                  setT({ ...t, quizzes: t.quizzes.map((q) => (q.id === quiz.id ? { ...q, attempts: [...q.attempts, a] } : q)) });
                  applyProgress(p);
                }}
              />
            ) : (
              <>
                {(opening || (media && media.type !== "audio")) && (
                  <div className="relative w-full bg-black" style={{ aspectRatio: media?.type === "pdf" ? undefined : "16/9" }}>
                    {opening ? (
                      <div className="absolute inset-0 flex items-center justify-center text-white/50"><Loader2 className="animate-spin" /></div>
                    ) : media?.type === "youtube" ? (
                      <iframe src={media.src} title={lesson?.title} className="absolute inset-0 h-full w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; web-share" allowFullScreen />
                    ) : media?.type === "video" ? (
                      <video key={media.src} src={media.src} controls autoPlay playsInline onEnded={() => lesson && mark(lesson.id, true)} className="absolute inset-0 h-full w-full" />
                    ) : media?.type === "pdf" ? (
                      <iframe src={media.src} title={lesson?.title} className="h-[70vh] w-full bg-white lg:h-[calc(100vh-190px)]" />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                        <ExternalLink size={28} className="text-white/60" />
                        <a href={media?.src} target="_blank" rel="noopener noreferrer" className={`${pill} bg-white text-black`}>Abrir aula</a>
                      </div>
                    )}
                  </div>
                )}
                {lesson && (
                  <div className="mx-auto max-w-[860px] px-5 py-7 md:px-8">
                    {modOf && !legacy && <p className="text-[14px] text-white/60">{modOf.title}</p>}
                    <h2 className="mt-1 text-[24px] font-semibold leading-tight md:text-[30px]">{lesson.title}</h2>
                    {media?.type === "audio" && <audio key={media.src} src={media.src} controls autoPlay onEnded={() => mark(lesson.id, true)} className="mt-5 w-full" />}
                    {err && <p role="alert" className="mt-3 text-[15px] text-red-300">{err}</p>}
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      {!preview && (
                        <button onClick={() => mark(lesson.id, !isDone)} aria-pressed={isDone} className={`${pill} ${isDone ? "bg-[var(--curso-ok,#fff)] text-[var(--curso-ok-on,#000)]" : "bg-white/10 hover:bg-white/20"}`}>
                          <CheckCircle2 size={17} /> {isDone ? "Concluída" : "Marcar como concluída"}
                        </button>
                      )}
                      {lesson.kind === "pdf" && media?.type === "pdf" && <button onClick={() => file(`/api/cursos/aula/${lesson.id}?download=1`)} className={`${pill} bg-white/10 hover:bg-white/20`}><Download size={16} /> Baixar PDF</button>}
                      {next && (
                        <button onClick={async () => { if (await mark(lesson.id, true)) go(next); }} className={`${pill} bg-white text-black hover:bg-white/85`}>
                          {next.type === "aula" ? "Próxima aula" : "Ir para a avaliação"} <ChevronRight size={17} />
                        </button>
                      )}
                    </div>
                    {lesson.objective && <p className="mt-8 text-[16px] leading-relaxed text-white/85"><b className="font-semibold text-white">Objetivo: </b>{lesson.objective}</p>}
                    {lesson.description && <p className="mt-5 whitespace-pre-line text-[16px] leading-relaxed text-white/85">{lesson.description}</p>}
                    {lesson.body && <div className="mt-7 max-w-[68ch] whitespace-pre-line text-[17px] leading-[1.7] text-white/90">{lesson.body}</div>}
                    {lesson.summary && <section className="mt-9 rounded-2xl bg-white/[0.07] p-6"><h3 className="text-[17px] font-semibold">Resumo</h3><p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed text-white/85">{lesson.summary}</p></section>}
                    <Files list={[...materials(lesson.id, "lesson_id"), ...materials(lesson.module_id, "module_id")]} onOpen={(id) => file(`/api/cursos/material/${id}`)} />
                  </div>
                )}
              </>
            )}
          </main>

          <aside className="border-t border-white/10 lg:w-[380px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
            {modules.map((m, mi) => {
              const isOpen = open[m.id] ?? mi === 0;
              const st = prog?.modules[m.id];
              const lock = locked(m);
              return (
                <section key={m.id} className="border-b border-white/10">
                  <button onClick={() => setOpen((o) => ({ ...o, [m.id]: !isOpen }))} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-white/[0.04] md:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold leading-snug">{legacy ? m.title : `${mi + 1}. ${m.title}`}</span>
                      {st && <span className="mt-0.5 block text-[13px] text-white/55">{st.complete ? "Concluído" : st.locked ? "Conclua o módulo anterior" : `${st.done} de ${st.required} aulas`}</span>}
                    </span>
                    {lock ? <Lock size={16} className="text-white/45" /> : <ChevronDown size={18} className={`shrink-0 text-white/50 transition-transform ${isOpen ? "rotate-180" : ""}`} />}
                  </button>
                  {isOpen && (
                    <ul className="pb-2">
                      {(m.objective || m.description) && <li className="whitespace-pre-line px-4 pb-3 text-[14px] leading-relaxed text-white/65 md:px-5">{m.description || m.objective}</li>}
                      {m.lessons.map((l: Lesson) => (
                        <Item
                          key={l.id}
                          active={cur?.type === "aula" && cur.id === l.id}
                          state={lock ? "locked" : done.includes(l.id) ? "done" : "todo"}
                          Icon={ICONS[l.kind] ?? PlayCircle}
                          title={l.title}
                          sub={[KIND[l.kind] ?? "Vídeo", l.duration_minutes && `${l.duration_minutes} min`, l.required === false && "Opcional"].filter(Boolean).join(", ")}
                          onClick={() => (unlocked && lock ? setErr("Conclua o módulo anterior para abrir esta aula.") : go({ type: "aula", id: l.id }))}
                        />
                      ))}
                      {t.quizzes.filter((q) => q.module_id === m.id).map((q) => (
                        <Item key={`q${q.id}`} active={quiz?.id === q.id} state={lock ? "locked" : passed(q) ? "done" : "todo"} Icon={ClipboardCheck} title={q.title} sub={q.required ? "Avaliação" : "Avaliação, opcional"} onClick={() => !lock && go({ type: "avaliacao", id: q.id })} />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
            {t.quizzes.filter((q) => q.module_id === null).map((q) => (
              <Item key={`f${q.id}`} active={quiz?.id === q.id} state={!unlocked ? "locked" : passed(q) ? "done" : "todo"} Icon={ClipboardCheck} title={q.title} sub="Avaliação final" onClick={() => unlocked && go({ type: "avaliacao", id: q.id })} />
            ))}
            {(t.completed_at || prog?.complete) && !preview && <Item active={cur?.type === "fim"} state="done" Icon={Award} title="Curso concluído" sub={t.course.certificate ? "Certificado" : ""} onClick={() => go({ type: "fim" })} />}
          </aside>
        </div>
      )}
    </div>
  );
}

function Files({ list, onOpen }: { list: Material[]; onOpen: (id: number) => void }) {
  if (!list.length) return null;
  return (
    <section className="mt-9">
      <h3 className="text-[17px] font-semibold">Materiais</h3>
      <ul className="mt-3 space-y-2">
        {list.map((m) => (
          <li key={m.id}>
            <button onClick={() => onOpen(m.id)} className="flex w-full items-center gap-3 rounded-xl bg-white/[0.07] px-4 py-3 text-left text-[15px] hover:bg-white/[0.12]">
              {m.kind === "link" ? <Link2 size={17} /> : <Download size={17} />}
              <span className="min-w-0 flex-1 truncate">{m.title}</span>
              <span className="text-[13px] text-white/55">{formatSize(m.file_size)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Item({ active, state, Icon, title, sub, onClick }: { active: boolean; state: "locked" | "done" | "todo"; Icon: typeof FileText; title: string; sub: string; onClick: () => void }) {
  return (
    <div>
      <button onClick={onClick} aria-current={active || undefined} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors md:px-5 ${active ? "bg-white/10" : "hover:bg-white/[0.05]"}`}>
        {state === "locked" ? <Lock size={16} className="shrink-0 text-white/40" aria-label="Bloqueada" /> : state === "done" ? <CheckCircle2 size={17} className="shrink-0 text-[var(--curso-ok,#fff)]" aria-label="Concluída" /> : <Circle size={17} className="shrink-0 text-white/35" aria-label="A fazer" />}
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[14.5px] ${active ? "font-semibold" : "text-white/85"}`}>{title}</span>
          {sub && <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-white/55"><Icon size={12} /> {sub}</span>}
        </span>
      </button>
    </div>
  );
}

/** Fim do curso: conclusão e certificado. */
function Finish({ t, courseId, name, authed, onIssued }: { t: Tree; courseId: number; name: string; authed: (u: string, b?: unknown) => Promise<{ ok: boolean; json: Record<string, unknown> & { error?: string } }>; onIssued: (code: string) => void }) {
  const [full, setFull] = useState(name);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center px-6 py-16 text-center md:py-24">
      <CheckCircle2 size={48} className="text-[var(--curso-ok,#fff)]" />
      <h2 className="mt-5 text-[32px] font-semibold leading-tight md:text-[42px]">Curso concluído</h2>
      {t.completed_at && <p className="mt-3 text-[16px] text-white/70">Você terminou em {new Date(t.completed_at).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}.</p>}
      {t.certificate ? (
        <a href={`/certificado/${t.certificate}`} target="_blank" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-medium text-black"><Award size={18} /> Ver certificado</a>
      ) : t.course.certificate ? (
        <form
          className="mt-9 w-full text-left"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr("");
            const { ok, json } = await authed("/api/escola/certificado", { course_id: courseId, name: full });
            setBusy(false);
            if (ok) onIssued(String(json.code));
            else setErr(json.error || "Não foi possível emitir.");
          }}
        >
          <label className="text-[15px]">
            Seu nome completo, como deve sair no certificado
            <input required value={full} maxLength={100} autoComplete="name" onChange={(e) => setFull(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/25 bg-transparent px-4 text-[16px] outline-none focus:border-white" />
          </label>
          {err && <p role="alert" className="mt-3 text-[15px] text-red-300">{err}</p>}
          <button disabled={busy} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-black disabled:opacity-60">{busy && <Loader2 size={16} className="animate-spin" />} Emitir certificado</button>
        </form>
      ) : null}
    </div>
  );
}
