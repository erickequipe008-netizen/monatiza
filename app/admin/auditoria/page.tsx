"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Loader2, Pencil, Search } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import PageHeader from "@/components/layout/PageHeader";
import { ALERT_LABEL, SHORT_WORDS, type AuditAlert } from "@/lib/audit";

type Status = "pendente" | "manter" | "reescrever" | "remover";

type Item = {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  created_at: string;
  pub_status: string;
  words: number;
  has_source: boolean;
  has_credit: boolean;
  alerts: AuditAlert[];
  details: string[];
  audit_status: Status;
};

const STATUS_LABEL: Record<Status, string> = {
  pendente: "Pendente",
  manter: "Manter",
  reescrever: "Reescrever",
  remover: "Remover",
};
const STATUS_CLS: Record<Status, string> = {
  pendente: "bg-gray-100 text-gray-600",
  manter: "bg-emerald-50 text-emerald-700",
  reescrever: "bg-amber-50 text-amber-700",
  remover: "bg-red-50 text-red-700",
};
const ALERT_CLS: Record<AuditAlert, string> = {
  curto: "bg-amber-50 text-amber-700",
  sem_fonte: "bg-orange-50 text-orange-700",
  residuo_ia: "bg-red-50 text-red-700",
  numero_titulo: "bg-purple-50 text-purple-700",
  parecido: "bg-blue-50 text-blue-700",
};
const ALERT_SHORT: Record<AuditAlert, string> = {
  curto: "Curto",
  sem_fonte: "Sem fonte",
  residuo_ia: "Resíduo IA",
  numero_titulo: "Nº no título",
  parecido: "Parecido",
};

async function api(method: "GET" | "POST", body?: unknown) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch("/api/admin/auditoria", {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, json: await res.json().catch(() => ({})) };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

function toCsv(rows: Item[]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ["Título", "URL", "Editoria", "Autor", "Data", "Palavras", "Tem fonte", "Crédito da foto", "Alertas", "Detalhes", "Status", "Publicação"];
  const lines = rows.map((r) =>
    [
      r.title,
      `https://www.monatiza.com/noticia/${r.slug}`,
      r.category,
      r.author,
      fmtDate(r.created_at),
      r.words,
      r.has_source ? "sim" : "não",
      r.has_credit ? "sim" : "não",
      r.alerts.map((a) => ALERT_LABEL[a]).join("; "),
      r.details.join("; "),
      STATUS_LABEL[r.audit_status],
      r.pub_status,
    ]
      .map(esc)
      .join(";")
  );
  return "\ufeff" + [head.map(esc).join(";"), ...lines].join("\r\n");
}

export default function AuditoriaPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [alert, setAlert] = useState<"" | AuditAlert | "nenhum">("");
  const [status, setStatus] = useState<"" | Status>("");
  const [onlyPublished, setOnlyPublished] = useState(true);

  useEffect(() => {
    (async () => {
      const { ok, json } = await api("GET");
      if (!ok) setError(json.error || "Não foi possível carregar a auditoria.");
      setItems(json.items || []);
      setSetupNeeded(!!json.setupNeeded);
      setLoading(false);
    })();
  }, []);

  const base = useMemo(() => items.filter((i) => !onlyPublished || i.pub_status === "publicado"), [items, onlyPublished]);
  const categories = useMemo(() => [...new Set(base.map((i) => i.category))].sort(), [base]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return base.filter(
      (i) =>
        (!term || i.title.toLowerCase().includes(term) || i.author.toLowerCase().includes(term)) &&
        (!cat || i.category === cat) &&
        (!status || i.audit_status === status) &&
        (!alert || (alert === "nenhum" ? i.alerts.length === 0 : i.alerts.includes(alert)))
    );
  }, [base, q, cat, status, alert]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { total: base.length, ok: 0 };
    for (const i of base) {
      if (!i.alerts.length) c.ok++;
      for (const a of i.alerts) c[a] = (c[a] || 0) + 1;
    }
    return c;
  }, [base]);

  async function mark(id: string, next: Status) {
    setSaving(id);
    const prev = items.find((i) => i.id === id)?.audit_status;
    setItems((list) => list.map((i) => (i.id === id ? { ...i, audit_status: next } : i)));
    const { ok, json } = await api("POST", { article_id: id, status: next });
    if (!ok) {
      setItems((list) => list.map((i) => (i.id === id && prev ? { ...i, audit_status: prev } : i)));
      window.alert(json.error || "Não foi possível salvar.");
    }
    setSaving(null);
  }

  function exportCsv() {
    const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `auditoria-monatiza-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  const select = "rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-[13px] outline-none focus:border-black";

  return (
    <>
      <PageHeader title="Auditoria" description="Revisão editorial das matérias — marcação interna, não altera a publicação" />
      <div className="space-y-4 p-6 md:p-8">
        {setupNeeded && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">
            <b>Falta um passo no Supabase:</b> rode <code>supabase/migrations/0035_auditoria_materias.sql</code> para salvar os status
            (Manter, Reescrever, Remover). Os alertas já funcionam.
          </div>
        )}
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</p>}

        {/* Resumo — clicar filtra */}
        {!loading && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setAlert("")} className={`rounded-xl border px-3 py-2 text-left ${alert === "" ? "border-black" : "border-gray-200 bg-white"}`}>
              <span className="block text-[18px] font-bold leading-none">{counts.total}</span>
              <span className="text-[11px] text-gray-500">matérias</span>
            </button>
            {(Object.keys(ALERT_LABEL) as AuditAlert[]).map((a) => (
              <button
                key={a}
                onClick={() => setAlert(alert === a ? "" : a)}
                className={`rounded-xl border px-3 py-2 text-left ${alert === a ? "border-black" : "border-gray-200 bg-white"}`}
                title={ALERT_LABEL[a]}
              >
                <span className="block text-[18px] font-bold leading-none">{counts[a] || 0}</span>
                <span className="text-[11px] text-gray-500">{ALERT_SHORT[a]}</span>
              </button>
            ))}
            <button onClick={() => setAlert(alert === "nenhum" ? "" : "nenhum")} className={`rounded-xl border px-3 py-2 text-left ${alert === "nenhum" ? "border-black" : "border-gray-200 bg-white"}`}>
              <span className="block text-[18px] font-bold leading-none text-emerald-700">{counts.ok}</span>
              <span className="text-[11px] text-gray-500">sem alertas</span>
            </button>
          </div>
        )}

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar título ou autor" className={`${select} w-56 pl-8`} />
          </label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={select} aria-label="Editoria">
            <option value="">Todas as editorias</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select value={alert} onChange={(e) => setAlert(e.target.value as typeof alert)} className={select} aria-label="Alerta">
            <option value="">Todos os alertas</option>
            {(Object.keys(ALERT_LABEL) as AuditAlert[]).map((a) => (
              <option key={a} value={a}>
                {ALERT_LABEL[a]}
              </option>
            ))}
            <option value="nenhum">Sem alertas</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={select} aria-label="Status">
            <option value="">Todos os status</option>
            {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-[13px] text-gray-600">
            <input type="checkbox" checked={onlyPublished} onChange={(e) => setOnlyPublished(e.target.checked)} className="accent-black" />
            Só publicadas
          </label>
          <div className="flex-1" />
          <span className="text-[12px] text-gray-400">{rows.length} na lista</span>
          <button onClick={exportCsv} disabled={!rows.length} className="flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#E0263B] disabled:opacity-40">
            <Download size={14} /> Exportar CSV
          </button>
        </div>

        {/* Tabela */}
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
          {loading ? (
            <p className="flex items-center gap-2 p-8 text-sm text-gray-400">
              <Loader2 size={16} className="animate-spin" /> Analisando as matérias…
            </p>
          ) : rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-gray-500">Nenhuma matéria com esses filtros.</p>
          ) : (
            <table className="w-full min-w-[1050px] text-left text-[13px]">
              <thead className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Título</th>
                  <th className="px-3 py-3 font-semibold">Editoria</th>
                  <th className="px-3 py-3 font-semibold">Autor</th>
                  <th className="px-3 py-3 font-semibold">Data</th>
                  <th className="px-3 py-3 text-right font-semibold">Palavras</th>
                  <th className="px-3 py-3 text-center font-semibold">Fonte</th>
                  <th className="px-3 py-3 text-center font-semibold">Crédito</th>
                  <th className="px-3 py-3 font-semibold">Alertas</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-gray-50/60">
                    <td className="max-w-[320px] px-4 py-3">
                      <p className="font-semibold leading-snug text-black">{r.title}</p>
                      <div className="mt-1 flex items-center gap-3 text-[12px] text-gray-400">
                        <a href={`/noticia/${r.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-black">
                          <ExternalLink size={12} /> Ver
                        </a>
                        <Link href={`/admin/articles/${r.id}`} className="inline-flex items-center gap-1 hover:text-black">
                          <Pencil size={12} /> Editar
                        </Link>
                        {r.pub_status !== "publicado" && <span className="rounded bg-gray-100 px-1.5 text-[11px]">{r.pub_status}</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-gray-600">{r.category}</td>
                    <td className="px-3 py-3 text-gray-600">{r.author}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-gray-500">{fmtDate(r.created_at)}</td>
                    <td className={`px-3 py-3 text-right tabular-nums ${r.words < SHORT_WORDS ? "font-semibold text-amber-700" : "text-gray-600"}`}>{r.words}</td>
                    <td className="px-3 py-3 text-center">{r.has_source ? "✓" : <span className="text-gray-300">—</span>}</td>
                    <td className="px-3 py-3 text-center">{r.has_credit ? "✓" : <span className="text-gray-300">—</span>}</td>
                    <td className="max-w-[260px] px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {r.alerts.length === 0 ? (
                          <span className="text-[12px] text-emerald-700">OK</span>
                        ) : (
                          r.alerts.map((a) => (
                            <span key={a} title={ALERT_LABEL[a]} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${ALERT_CLS[a]}`}>
                              {ALERT_SHORT[a]}
                            </span>
                          ))
                        )}
                      </div>
                      {r.details.map((d) => (
                        <p key={d} className="mt-1 text-[11px] leading-snug text-gray-500">
                          {d}
                        </p>
                      ))}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={r.audit_status}
                        onChange={(e) => mark(r.id, e.target.value as Status)}
                        disabled={saving === r.id}
                        aria-label={`Status de ${r.title}`}
                        className={`rounded-lg border-0 px-2 py-1.5 text-[12px] font-semibold outline-none ${STATUS_CLS[r.audit_status]}`}
                      >
                        {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <p className="text-[12px] text-gray-400">
          Critérios internos da Monatiza (não são regras do Google): texto curto = menos de {SHORT_WORDS} palavras; “sem fonte” = sem link externo nem
          menção “Fonte:”; semelhança estimada a partir de trechos de 5 palavras.
        </p>
      </div>
    </>
  );
}
