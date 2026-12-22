import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { bylineName } from "@/lib/authors";
import { requireAdmin, isSetupMissing } from "@/lib/adminServer";
import {
  plainBody,
  wordCount,
  hasSource,
  hasPhotoCredit,
  aiResidue,
  titleCountMismatch,
  signature,
  similarity,
  SHORT_WORDS,
  SIMILAR_THRESHOLD,
  type AuditAlert,
} from "@/lib/audit";

export const runtime = "nodejs";
export const maxDuration = 60;

const STATUSES = ["pendente", "manter", "reescrever", "remover"] as const;
type AuditStatus = (typeof STATUSES)[number];

type Row = {
  id: string | number;
  slug: string;
  title: string;
  category: string | null;
  journalist_name: string | null;
  author: string | null;
  created_at: string;
  status: string;
  content: string | null;
  sources?: unknown;
  photo_credit?: string | null;
};

// Tabela da auditoria: todas as matérias com contagem de palavras e alertas.
export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const rows: Row[] = [];
  for (let from = 0; from < 10000; from += 500) {
    const { data, error } = await supabaseAdmin
      .from("articles")
      .select("*") // inclui fontes/crédito quando as colunas existirem
      .order("created_at", { ascending: false })
      .range(from, from + 499);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    rows.push(...((data as Row[]) || []));
    if (!data || data.length < 500) break;
  }

  const marks = await supabaseAdmin.from("article_audit").select("article_id, status, note");
  const markMap = new Map((marks.data || []).map((m) => [String(m.article_id), m]));

  const items = rows.map((r) => {
    const html = r.content || "";
    const text = plainBody(html);
    const words = wordCount(text);
    const residue = aiResidue(html);
    const count = titleCountMismatch(r.title, html);
    const source = (Array.isArray(r.sources) && r.sources.length > 0) || hasSource(html);
    const alerts: AuditAlert[] = [];
    const details: string[] = [];
    if (words < SHORT_WORDS) alerts.push("curto");
    if (!source) alerts.push("sem_fonte");
    if (residue.length) {
      alerts.push("residuo_ia");
      details.push(`Resíduo: ${residue.join(", ")}`);
    }
    if (count) {
      alerts.push("numero_titulo");
      details.push(`Título promete ${count.promised}, texto tem ${count.found}`);
    }
    const byline = bylineName(r.journalist_name, r.author);
    return {
      id: String(r.id),
      slug: r.slug,
      title: r.title,
      category: r.category || "—",
      author: byline,
      created_at: r.created_at,
      pub_status: r.status,
      words,
      has_source: source,
      has_credit: !!r.photo_credit || hasPhotoCredit(html),
      alerts,
      details,
      similar_to: [] as { id: string; title: string; score: number }[],
      audit_status: ((markMap.get(String(r.id))?.status as AuditStatus) || "pendente") as AuditStatus,
      note: (markMap.get(String(r.id))?.note as string | null) ?? null,
      _sig: signature(text),
    };
  });

  // textos muito parecidos dentro do site
  for (let i = 0; i < items.length; i++) {
    const a = items[i]._sig;
    if (!a) continue;
    for (let j = i + 1; j < items.length; j++) {
      const b = items[j]._sig;
      if (!b) continue;
      const s = similarity(a, b);
      if (s >= SIMILAR_THRESHOLD) {
        items[i].similar_to.push({ id: items[j].id, title: items[j].title, score: s });
        items[j].similar_to.push({ id: items[i].id, title: items[i].title, score: s });
      }
    }
  }
  for (const it of items) {
    if (it.similar_to.length) {
      it.alerts.push("parecido");
      const best = [...it.similar_to].sort((x, y) => y.score - x.score)[0];
      it.details.push(`Parecida (${Math.round(best.score * 100)}%) com: ${best.title}`);
    }
  }

  return NextResponse.json({
    items: items.map(({ _sig, ...rest }) => (void _sig, rest)),
    setupNeeded: isSetupMissing(marks.error?.message),
  });
}

// Marca o status interno (não muda a publicação).
export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { article_id?: string; status?: string; note?: string };
  if (!b.article_id || !STATUSES.includes(b.status as AuditStatus))
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  const { error } = await supabaseAdmin.from("article_audit").upsert(
    {
      article_id: String(b.article_id),
      status: b.status,
      note: b.note?.slice(0, 500) ?? null,
      updated_by: admin.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "article_id" }
  );
  if (error)
    return NextResponse.json(
      { error: isSetupMissing(error.message) ? "Rode o script supabase/migrations/0035_auditoria_materias.sql no Supabase." : error.message },
      { status: 500 }
    );
  return NextResponse.json({ ok: true });
}
