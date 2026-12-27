"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { adminApi, box, Btn, card, Check, Err, escolaApi, Label, quietBtn, Tabs, uploadFile } from "@/components/admin/escola/ui";
import { LEVELS, STATUSES, type AnswerRecord, type Status } from "@/lib/lmsCore";

type Cat = { id: number; name: string; description: string | null; image_url: string | null; active: boolean };
type Ins = { id: number; name: string; role: string | null; bio: string | null; photo_url: string | null };
type Track = { id: number; title: string; description: string | null; goal: string | null; level: string | null; published: boolean };
type Ref = { course_id: number | null; module_id: number | null; lesson_id: number | null };
type Data = {
  categories: Cat[];
  instructors: Ins[];
  tracks: Track[];
  items: (Ref & { track_id: number })[];
  courses: { id: number; title: string }[];
  modules: { id: number; course_id: number; title: string }[];
  lessons: { id: number; module_id: number; title: string }[];
};

const TABS = [["trilhas", "Trilhas"], ["categorias", "Categorias"], ["instrutores", "Instrutores"], ["correcoes", "Correções"], ["relatorios", "Relatórios"]] as const;
const day = (d?: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "");

export default function GestaoPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("trilhas");
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    const { ok, json } = await adminApi<Data>("/api/admin/escola?view=gestao");
    if (ok) setD(json);
    else setErr(json.error || "Não foi possível abrir.");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  /** Salva, recarrega e devolve se deu certo. */
  const run = async (body: object) => {
    const { ok, json } = await escolaApi(body);
    setErr(ok ? "" : json.error || "Não foi possível salvar.");
    if (ok) await load();
    return ok;
  };
  return (
    <>
      <PageHeader title="Gestão dos cursos" />
      <div className="max-w-4xl space-y-4 p-6 md:p-8">
        <Link href="/admin/cursos" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gray-500 hover:text-black"><ArrowLeft size={15} /> Cursos</Link>
        <Tabs items={TABS} value={tab} set={(t) => { setTab(t); setErr(""); }} />
        <Err>{err}</Err>
        {tab === "correcoes" ? <Grading /> : tab === "relatorios" ? <Reports /> : !d ? null : tab === "trilhas" ? <Tracks d={d} run={run} /> : tab === "categorias" ? <Categories d={d} run={run} /> : <Instructors d={d} run={run} />}
      </div>
    </>
  );
}

type Run = (b: object) => Promise<boolean>;

function Photo({ url, set, label }: { url: string; set: (u: string) => void; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-3">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-12 w-12 rounded-lg object-cover" />
      )}
      <label className={`${quietBtn} cursor-pointer`}>
        {busy ? "Enviando" : url ? `Trocar ${label}` : `Escolher ${label}`}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            const up = await uploadFile(f, "cover").catch((x: Error) => { alert(x.message); return null; });
            if (up?.publicUrl) set(up.publicUrl);
            setBusy(false);
          }}
        />
      </label>
    </div>
  );
}

function Categories({ d, run }: { d: Data; run: Run }) {
  const [e, setE] = useState<Partial<Cat> | null>(null);
  const move = (i: number, by: number) => {
    const ids = d.categories.map((c) => c.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    run({ action: "categorias-ordenar", ids });
  };
  if (e)
    return (
      <form className={`${card} space-y-4`} onSubmit={async (x) => { x.preventDefault(); if (await run({ action: "categoria-salvar", ...e })) setE(null); }}>
        <Label t="Nome"><input required value={e.name || ""} onChange={(x) => setE({ ...e, name: x.target.value })} className={box} /></Label>
        <Label t="Descrição"><textarea rows={3} value={e.description || ""} onChange={(x) => setE({ ...e, description: x.target.value })} className={box} /></Label>
        <Photo label="foto" url={e.image_url || ""} set={(u) => setE({ ...e, image_url: u })} />
        <Check t="Visível no site" on={e.active !== false} set={(v) => setE({ ...e, active: v })} />
        <div className="flex gap-2"><Btn>Salvar</Btn><button type="button" onClick={() => setE(null)} className={quietBtn}>Voltar</button></div>
      </form>
    );
  return (
    <>
      <ul className={`${card} divide-y divide-gray-100 !py-1`}>
        {d.categories.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 py-2.5">
            <button onClick={() => setE(c)} className="min-w-0 flex-1 truncate text-left text-[14px] font-semibold hover:underline">{c.name}{!c.active && <span className="font-normal text-gray-400"> (oculta)</span>}</button>
            <button aria-label="Subir" disabled={!i} onClick={() => move(i, -1)} className="p-1 text-gray-400 disabled:opacity-25"><ArrowUp size={15} /></button>
            <button aria-label="Descer" disabled={i === d.categories.length - 1} onClick={() => move(i, 1)} className="p-1 text-gray-400 disabled:opacity-25"><ArrowDown size={15} /></button>
          </li>
        ))}
      </ul>
      <button onClick={() => setE({})} className={quietBtn}><Plus size={14} /> Nova categoria</button>
    </>
  );
}

function Instructors({ d, run }: { d: Data; run: Run }) {
  const [e, setE] = useState<Partial<Ins> | null>(null);
  if (e)
    return (
      <form className={`${card} space-y-4`} onSubmit={async (x) => { x.preventDefault(); if (await run({ action: "instrutor-salvar", ...e })) setE(null); }}>
        <Label t="Nome"><input required value={e.name || ""} onChange={(x) => setE({ ...e, name: x.target.value })} className={box} /></Label>
        <Label t="Função ou especialidade"><input value={e.role || ""} onChange={(x) => setE({ ...e, role: x.target.value })} className={box} /></Label>
        <Label t="Sobre"><textarea rows={4} value={e.bio || ""} onChange={(x) => setE({ ...e, bio: x.target.value })} className={box} /></Label>
        <Photo label="foto" url={e.photo_url || ""} set={(u) => setE({ ...e, photo_url: u })} />
        <div className="flex gap-2"><Btn>Salvar</Btn><button type="button" onClick={() => setE(null)} className={quietBtn}>Voltar</button></div>
      </form>
    );
  return (
    <>
      {d.instructors.length > 0 && (
        <ul className={`${card} divide-y divide-gray-100 !py-1`}>
          {d.instructors.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2.5">
              <button onClick={() => setE(c)} className="min-w-0 flex-1 text-left"><span className="block text-[14px] font-semibold hover:underline">{c.name}</span><span className="text-[12px] text-gray-400">{c.role}</span></button>
              <button aria-label={`Excluir ${c.name}`} onClick={() => confirm(`Excluir ${c.name}? Os cursos ficam sem instrutor definido.`) && run({ action: "instrutor-excluir", id: c.id })} className="p-1 text-gray-300 hover:text-red-600"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      <button onClick={() => setE({})} className={quietBtn}><Plus size={14} /> Novo instrutor</button>
    </>
  );
}

function Tracks({ d, run }: { d: Data; run: Run }) {
  const [e, setE] = useState<(Partial<Track> & { items: Ref[] }) | null>(null);
  const [pick, setPick] = useState({ course: 0, module: 0, lesson: 0 });
  const nameOf = (r: Ref) => {
    if (r.course_id) return ["Curso", d.courses.find((c) => c.id === r.course_id)?.title];
    const l = d.lessons.find((x) => x.id === r.lesson_id);
    const m = d.modules.find((x) => x.id === (r.module_id ?? l?.module_id));
    const course = d.courses.find((c) => c.id === m?.course_id)?.title;
    return r.lesson_id ? ["Aula", `${l?.title}, de ${course}`] : ["Módulo", `${m?.title}, de ${course}`];
  };
  if (!e)
    return (
      <>
        {d.tracks.length > 0 && (
          <ul className={`${card} divide-y divide-gray-100 !py-1`}>
            {d.tracks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <button onClick={() => setE({ ...t, items: d.items.filter((i) => i.track_id === t.id) })} className="min-w-0 flex-1 text-left">
                  <span className="block text-[14px] font-semibold hover:underline">{t.title}</span>
                  <span className="text-[12px] text-gray-400">{t.published ? "Publicada" : "Rascunho"}, {d.items.filter((i) => i.track_id === t.id).length} itens</span>
                </button>
                <button aria-label={`Excluir ${t.title}`} onClick={() => confirm(`Excluir a trilha "${t.title}"? Os cursos continuam.`) && run({ action: "trilha-excluir", id: t.id })} className="p-1 text-gray-300 hover:text-red-600"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
        <button onClick={() => setE({ items: [] })} className={quietBtn}><Plus size={14} /> Nova trilha</button>
      </>
    );
  const set = (p: object) => setE({ ...e, ...p });
  const move = (i: number, by: number) => {
    const items = [...e.items];
    [items[i], items[i + by]] = [items[i + by], items[i]];
    set({ items });
  };
  const mods = d.modules.filter((m) => m.course_id === pick.course);
  return (
    <form className={`${card} space-y-4`} onSubmit={async (x) => { x.preventDefault(); if (await run({ action: "trilha-salvar", ...e })) setE(null); }}>
      <Label t="Nome da trilha"><input required value={e.title || ""} onChange={(x) => set({ title: x.target.value })} className={box} /></Label>
      <Label t="Descrição"><textarea rows={2} value={e.description || ""} onChange={(x) => set({ description: x.target.value })} className={box} /></Label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Label t="Objetivo profissional"><input value={e.goal || ""} onChange={(x) => set({ goal: x.target.value })} className={box} /></Label>
        <Label t="Nível">
          <select value={e.level || ""} onChange={(x) => set({ level: x.target.value })} className={box}><option value="">Não definido</option>{Object.entries(LEVELS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        </Label>
      </div>
      <div>
        <p className="mb-1.5 text-[12px] font-semibold text-gray-500">Conteúdo, em ordem</p>
        <ol className="space-y-1.5">
          {e.items.map((r, i) => {
            const [type, name] = nameOf(r);
            return (
              <li key={i} className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[13px]">
                <span className="w-14 shrink-0 text-gray-400">{type}</span>
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <button type="button" aria-label="Subir" disabled={!i} onClick={() => move(i, -1)} className="p-1 text-gray-400 disabled:opacity-25"><ArrowUp size={14} /></button>
                <button type="button" aria-label="Descer" disabled={i === e.items.length - 1} onClick={() => move(i, 1)} className="p-1 text-gray-400 disabled:opacity-25"><ArrowDown size={14} /></button>
                <button type="button" aria-label="Tirar da trilha" onClick={() => set({ items: e.items.filter((_, k) => k !== i) })} className="p-1 text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>
              </li>
            );
          })}
        </ol>
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <select aria-label="Curso" value={pick.course} onChange={(x) => setPick({ course: +x.target.value, module: 0, lesson: 0 })} className={box}><option value={0}>Escolha o curso</option>{d.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <select aria-label="Módulo" disabled={!pick.course} value={pick.module} onChange={(x) => setPick({ ...pick, module: +x.target.value, lesson: 0 })} className={box}><option value={0}>Curso inteiro</option>{mods.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
          <select aria-label="Aula" disabled={!pick.module} value={pick.lesson} onChange={(x) => setPick({ ...pick, lesson: +x.target.value })} className={box}><option value={0}>Módulo inteiro</option>{d.lessons.filter((l) => l.module_id === pick.module).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select>
          <button
            type="button"
            disabled={!pick.course}
            className={quietBtn}
            onClick={() => {
              set({ items: [...e.items, { course_id: pick.module ? null : pick.course, module_id: pick.module && !pick.lesson ? pick.module : null, lesson_id: pick.lesson || null }] });
              setPick({ course: 0, module: 0, lesson: 0 });
            }}
          >
            Adicionar
          </button>
        </div>
      </div>
      <Check t="Publicada" on={e.published === true} set={(v) => set({ published: v })} />
      <div className="flex gap-2"><Btn>Salvar trilha</Btn><button type="button" onClick={() => setE(null)} className={quietBtn}>Voltar</button></div>
    </form>
  );
}

type Attempt = { id: number; number: number; answers: AnswerRecord[]; created_at: string; student?: { name: string; email: string }; course_quizzes: { title: string; min_score: number; courses: { title: string } } };

function Grading() {
  const [list, setList] = useState<Attempt[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    const { ok, json } = await adminApi<{ attempts: Attempt[] }>("/api/admin/escola?view=correcoes");
    if (ok) setList(json.attempts);
    else setErr(json.error || "Não foi possível abrir.");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  if (err) return <Err>{err}</Err>;
  if (!list) return null;
  if (!list.length) return <p className="text-[13px] text-gray-500">Nenhuma avaliação esperando correção.</p>;
  return <div className="space-y-4">{list.map((a) => <GradeOne key={a.id} a={a} done={load} />)}</div>;
}

function GradeOne({ a, done }: { a: Attempt; done: () => Promise<void> }) {
  const [rights, setRights] = useState<Record<number, boolean>>({});
  const [feedback, setFeedback] = useState("");
  const [err, setErr] = useState("");
  const open = a.answers.map((x, i) => (x.right === null ? i : -1)).filter((i) => i >= 0);
  return (
    <form
      className={`${card} space-y-4 text-[13px]`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (open.some((i) => rights[i] === undefined)) return setErr("Marque certo ou errado em todas as respostas escritas.");
        const { ok, json } = await escolaApi({ action: "corrigir", id: a.id, rights: a.answers.map((_, i) => rights[i] === true), feedback });
        if (ok) await done();
        else setErr(json.error || "Não foi possível salvar.");
      }}
    >
      <p><b>{a.student?.name}</b> <span className="text-gray-400">{a.student?.email}, {day(a.created_at)}</span><br />{a.course_quizzes.title}, {a.course_quizzes.courses.title}</p>
      {open.map((i) => (
        <div key={i} className="rounded-xl bg-gray-50 p-4">
          <p className="font-semibold">{a.answers[i].prompt}</p>
          <p className="mt-1.5 whitespace-pre-line text-gray-700">{a.answers[i].answer || "Sem resposta"}</p>
          <div className="mt-3 flex gap-5">
            {[true, false].map((v) => <label key={String(v)} className="flex items-center gap-1.5"><input type="radio" name={`r${a.id}-${i}`} checked={rights[i] === v} onChange={() => setRights({ ...rights, [i]: v })} /> {v ? "Certo" : "Errado"}</label>)}
          </div>
        </div>
      ))}
      <Label t="Comentário para o aluno"><textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} className={box} /></Label>
      <Err>{err}</Err>
      <Btn>Salvar correção</Btn>
    </form>
  );
}

type Summary = { id: number; title: string; status: Status; enrolled: number; completed: number; certificates: number };
type Student = { name: string; email: string; pct: number; enrolled_at: string; last_access_at: string; completed_at: string | null };

function Reports() {
  const [rows, setRows] = useState<Summary[] | null>(null);
  const [one, setOne] = useState<{ course: { title: string }; students: Student[] } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    adminApi<{ courses: Summary[] }>("/api/admin/escola?view=relatorio").then(({ ok, json }) => (ok ? setRows(json.courses) : setErr(json.error || "Não foi possível abrir.")));
  }, []);
  const th = "px-4 py-2.5 text-left font-semibold text-gray-500";
  const td = "px-4 py-2.5";
  if (err) return <Err>{err}</Err>;
  if (one)
    return (
      <>
        <button onClick={() => setOne(null)} className={quietBtn}><ArrowLeft size={14} /> Todos os cursos</button>
        <h2 className="text-[16px] font-bold">{one.course.title}</h2>
        {one.students.length ? (
          <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
            <table className="w-full whitespace-nowrap text-[13px]">
              <thead><tr className="border-b border-gray-100"><th className={th}>Aluno</th><th className={th}>Progresso</th><th className={th}>Começou</th><th className={th}>Último acesso</th><th className={th}>Concluiu</th></tr></thead>
              <tbody>{one.students.map((s) => <tr key={s.email} className="border-b border-gray-50 last:border-0"><td className={td}>{s.name}<br /><span className="text-gray-400">{s.email}</span></td><td className={td}>{s.pct}%</td><td className={td}>{day(s.enrolled_at)}</td><td className={td}>{day(s.last_access_at)}</td><td className={td}>{day(s.completed_at)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <p className="text-[13px] text-gray-500">Ninguém abriu este curso ainda.</p>}
      </>
    );
  if (!rows) return null;
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
      <table className="w-full whitespace-nowrap text-[13px]">
        <thead><tr className="border-b border-gray-100"><th className={th}>Curso</th><th className={th}>Status</th><th className={th}>Alunos</th><th className={th}>Concluíram</th><th className={th}>Certificados</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-gray-50 last:border-0">
              <td className={td}><button className="font-semibold hover:underline" onClick={async () => { const { ok, json } = await adminApi<{ course: { title: string }; students: Student[] }>(`/api/admin/escola?view=relatorio&id=${r.id}`); if (ok) setOne(json); else setErr(json.error || ""); }}>{r.title}</button></td>
              <td className={td}>{STATUSES[r.status]}</td><td className={td}>{r.enrolled}</td><td className={td}>{r.completed}</td><td className={td}>{r.certificates}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
