import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { columnistPlanStatus } from "@/lib/columnistAccess";
import { SCHOOL_THEMES, TRIAL_DAYS, type CourseInfo, type PlanKey, type SchoolCourse, type Showcase, type StudentPlan } from "@/lib/school";

type Row = Record<string, unknown>;

export type SubRow = {
  user_id: string;
  /** "teste" = teste grátis; o curso escolhido fica em last_payment_ref ("teste:<id>") */
  plan: PlanKey | "teste" | null;
  status: StudentPlan["status"];
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  last_payment_ref: string | null;
};

// ── Acesso ────────────────────────────────────────────────────────

export async function getSub(userId: string): Promise<SubRow | null> {
  const { data } = await supabaseAdmin.from("student_subscriptions").select("*").eq("user_id", userId).maybeSingle();
  return (data as SubRow | null) ?? null;
}

/** Mensal vale enquanto a Stripe disser "active"; anual vale até a data. */
export function subIsActive(s: SubRow | null, now = Date.now()): boolean {
  if (!s || s.status !== "active" || s.plan === "teste") return false; // teste não é plano pago
  if (s.plan === "anual") return !!s.current_period_end && new Date(s.current_period_end).getTime() > now;
  return true;
}

/** Teste grátis: vale até a data e só para o curso escolhido. */
export function trialOf(s: SubRow | null, now = Date.now()): StudentPlan["trial"] {
  const id = s?.plan === "teste" ? Number(s.last_payment_ref?.split(":")[1]) : 0;
  if (!s?.current_period_end || !id) return null;
  return { course_id: id, until: s.current_period_end, active: new Date(s.current_period_end).getTime() > now };
}

export function planOf(s: SubRow | null): StudentPlan {
  if (!s?.plan || s.plan === "teste")
    return { plan: null, status: "none", active: false, until: null, canceling: false, trial: trialOf(s), canTrial: !s?.plan };
  const active = subIsActive(s);
  return {
    plan: s.plan,
    status: s.status === "active" && !active ? "canceled" : s.status, // anual vencido
    active,
    until: s.current_period_end,
    canceling: !!s.cancel_at_period_end,
    trial: null,
    canTrial: false,
  };
}

export type Access = { student: boolean; columnist: boolean; purchased: Set<number>; sub: SubRow | null; /** curso do teste grátis em andamento */ trial: number | null };

export async function getAccess(userId: string): Promise<Access> {
  const [sub, col, buys] = await Promise.all([
    getSub(userId),
    columnistPlanStatus(userId),
    supabaseAdmin.from("course_purchases").select("course_id").eq("user_id", userId),
  ]);
  const trial = trialOf(sub);
  return {
    sub,
    trial: trial?.active ? trial.course_id : null,
    student: subIsActive(sub),
    columnist: col === "active",
    purchased: new Set(((buys.data || []) as { course_id: number }[]).map((b) => b.course_id)),
  };
}

export const audienceOf = (c: Row) => (c.audience as string | undefined) || "colunistas";

/** Pode abrir as aulas deste curso? Única regra de acesso do site. */
export function canOpen(c: Row, a: Access): boolean {
  const aud = audienceOf(c);
  if (a.columnist && aud !== "alunos") return true;
  if (a.purchased.has(c.id as number)) return true;
  if (a.trial === c.id && aud !== "colunistas") return true;
  if (c.is_free === true && aud !== "colunistas") return true; // gratuito: basta ter conta
  return a.student && aud !== "colunistas" && c.in_plan !== false;
}

/** Aberto só por causa do teste grátis. */
export const onlyTrial = (c: Row, a: Access) => canOpen(c, a) && !canOpen(c, { ...a, trial: null });

/** Começa o teste grátis. Uma vez por conta: só grava se ela nunca teve plano nem teste. */
export async function startTrial(userId: string, courseId: number): Promise<boolean> {
  const t = supabaseAdmin.from("student_subscriptions");
  must((await t.upsert({ user_id: userId, status: "pending" }, { onConflict: "user_id", ignoreDuplicates: true })).error);
  const { data, error } = await supabaseAdmin
    .from("student_subscriptions")
    .update({
      plan: "teste",
      status: "active",
      current_period_end: new Date(Date.now() + TRIAL_DAYS * 864e5).toISOString(),
      last_payment_ref: `teste:${courseId}`,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .is("plan", null)
    .select("user_id");
  must(error);
  return !!data?.length;
}

// ── Catálogo ──────────────────────────────────────────────────────

/** Aulas publicadas por curso. */
export async function lessonCounts(): Promise<Map<number, number>> {
  const { data } = await supabaseAdmin.from("course_lessons").select("*").limit(5000);
  const m = new Map<number, number>();
  for (const r of ((data || []) as { course_id: number; published?: boolean }[]).filter((x) => x.published !== false)) m.set(r.course_id, (m.get(r.course_id) || 0) + 1);
  return m;
}

/** Copia só os campos públicos (sem file_path e youtube_id). */
export const toPublic = (c: Row, lessons: number): SchoolCourse => ({
  id: c.id as number,
  slug: (c.slug as string) || null,
  title: c.title as string,
  description: (c.description as string) || null,
  cover_url: (c.cover_url as string) || null,
  category: (c.category as string) || null,
  in_plan: c.in_plan !== false,
  price_cents: (c.price_cents as number) || null,
  lessons: lessons || (c.file_path || c.youtube_id ? 1 : 0),
  created_at: c.created_at as string,
  is_free: c.is_free === true,
  level: (c.level as SchoolCourse["level"]) || null,
  workload_minutes: (c.workload_minutes as number) || null,
});

/** Cursos publicados para alunos. Sem o SQL 0038, volta vazio. */
export async function schoolCourseRows(): Promise<Row[]> {
  const { data } = await supabaseAdmin
    .from("courses")
    .select("*")
    .in("audience", ["alunos", "todos"])
    .order("created_at", { ascending: false });
  return ((data || []) as Row[]).filter((c) => c.published !== false);
}

/** Categorias ativas, na ordem do admin. Sem o SQL 0039, usa as quatro do site. */
export async function schoolCategories(): Promise<{ name: string; description: string | null; image_url: string | null }[]> {
  const { data } = await supabaseAdmin.from("course_categories").select("name, description, image_url").eq("active", true).order("position").order("id");
  return data?.length ? data : SCHOOL_THEMES.map((name) => ({ name, description: null, image_url: null }));
}

export async function publicCourses(): Promise<SchoolCourse[]> {
  const [rows, counts] = await Promise.all([schoolCourseRows(), lessonCounts()]);
  return rows.map((c) => toPublic(c, counts.get(c.id as number) ?? 0)).filter((c) => c.slug);
}

/**
 * Dados reais para apresentar a plataforma na página inicial: cursos publicados e a
 * estrutura do mais completo. Aulas só do primeiro módulo; dos outros, apenas o nome.
 */
export async function showcase(): Promise<Showcase> {
  const courses = await publicCourses();
  const c = [...courses].sort((a, b) => Number(!!b.cover_url) - Number(!!a.cover_url) || b.lessons - a.lessons)[0];
  if (!c) return { courses, featured: null };
  const { treeOf, visible } = await import("@/lib/lms");
  const t = visible(await treeOf(c.id));
  if (!t.modules.length) return { courses, featured: null };
  return {
    courses,
    featured: {
      course: c,
      materials: t.materials.length,
      modules: t.modules.map((m, i) => ({
        id: m.id,
        title: m.title,
        lessons: i ? [] : m.lessons.map((l) => ({ id: l.id, title: l.title, kind: l.kind, minutes: l.duration_minutes || null })),
      })),
    },
  };
}

/** Ficha do curso mostrada no painel: apresentação, objetivo, para quem é, professor. */
export async function courseInfo(c: Row): Promise<CourseInfo> {
  const { data: ins } = c.instructor_id
    ? await supabaseAdmin.from("course_instructors").select("name, role, bio, photo_url").eq("id", c.instructor_id).maybeSingle()
    : { data: null };
  const s = (k: string) => (c[k] as string) || null;
  return {
    presentation: s("presentation"),
    objective: s("objective"),
    target_audience: s("target_audience"),
    prerequisites: s("prerequisites"),
    skills: ((c.skills as string[]) || []).filter(Boolean),
    instructor: ins as CourseInfo["instructor"],
  };
}

// ── Pagamentos ────────────────────────────────────────────────────

/** Erro do banco precisa estourar: a Stripe reenvia o evento depois. */
function must(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : v?.id ?? null);

/** O fim do período mudou de lugar conforme a versão da API da Stripe. */
function periodEndOf(sub: Stripe.Subscription): string | null {
  const s = sub as unknown as { current_period_end?: number; items?: { data?: { current_period_end?: number }[] } };
  const v = s.current_period_end ?? s.items?.data?.[0]?.current_period_end;
  return typeof v === "number" ? new Date(v * 1000).toISOString() : null;
}

function statusOf(sub: Stripe.Subscription): SubRow["status"] {
  if (sub.status === "active" || sub.status === "trialing") return "active";
  if (sub.status === "past_due" || sub.status === "unpaid" || sub.status === "paused") return "past_due";
  if (sub.status === "incomplete") return "pending";
  return "canceled";
}

const subFields = (sub: Stripe.Subscription) => ({
  status: statusOf(sub),
  current_period_end: periodEndOf(sub),
  cancel_at_period_end: !!sub.cancel_at_period_end || !!sub.cancel_at,
  updated_at: new Date().toISOString(),
});

/** Mudança na assinatura mensal (renovou, falhou, cancelou). */
export async function syncStudentSub(sub: Stripe.Subscription) {
  const { error } = await supabaseAdmin.from("student_subscriptions").update(subFields(sub)).eq("stripe_subscription_id", sub.id);
  must(error);
}

type Payment = {
  user_id: string;
  kind: "mensal" | "anual" | "curso";
  description: string;
  course_id?: number | null;
  ref: string;
  payment_intent?: string | null;
  amount_cents: number | null;
};

async function recordPayment(p: Payment) {
  const { error } = await supabaseAdmin.from("student_payments").upsert(p, { onConflict: "ref", ignoreDuplicates: true });
  must(error);
}

/** Cobrança mensal paga: entra no histórico do aluno. */
export async function recordInvoice(inv: Stripe.Invoice, userId: string) {
  if (!inv.id || !inv.amount_paid) return;
  await recordPayment({
    user_id: userId,
    kind: "mensal",
    description: "Plano mensal",
    ref: inv.id,
    amount_cents: inv.amount_paid,
  });
}

export function addYear(from: Date): Date {
  const d = new Date(from);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d;
}

/**
 * Libera o que foi pago. Chamado pelo webhook e também quando o aluno volta
 * do pagamento; pode rodar várias vezes sem duplicar nada.
 * Retorna false se o pagamento ainda não compensou (Pix aberto).
 */
export async function fulfillSchoolSession(session: Stripe.Checkout.Session): Promise<boolean> {
  const type = session.metadata?.type;
  const userId = session.metadata?.user_id;
  if (!type || !userId) return false;
  if (session.status !== "complete" || session.payment_status === "unpaid") return false;
  const customer = idOf(session.customer);
  const now = new Date();

  if (type === "escola_curso") {
    const courseId = Number(session.metadata?.course_id);
    await recordPayment({
      user_id: userId,
      kind: "curso",
      description: session.metadata?.title || "Curso avulso",
      course_id: courseId,
      ref: session.id,
      payment_intent: idOf(session.payment_intent),
      amount_cents: session.amount_total,
    });
    // reembolsado não volta a ser liberado por um evento repetido
    const { data: pay } = await supabaseAdmin.from("student_payments").select("refunded_at").eq("ref", session.id).maybeSingle();
    if (pay?.refunded_at) return true;
    const { error } = await supabaseAdmin
      .from("course_purchases")
      .upsert(
        { user_id: userId, course_id: courseId, stripe_session_id: session.id, amount_cents: session.amount_total },
        { onConflict: "user_id,course_id", ignoreDuplicates: true }
      );
    must(error);
    return true;
  }

  if (type === "escola_mensal") {
    const subId = idOf(session.subscription);
    if (!subId) return false;
    const sub = await getStripe().subscriptions.retrieve(subId);
    const row = await getSub(userId);
    // evento antigo, de uma assinatura que já acabou: não mexe no plano atual
    if (statusOf(sub) === "canceled" && row?.stripe_subscription_id !== sub.id) return true;
    const { error } = await supabaseAdmin.from("student_subscriptions").upsert(
      { user_id: userId, plan: "mensal", stripe_customer_id: customer, stripe_subscription_id: sub.id, ...subFields(sub) },
      { onConflict: "user_id" }
    );
    must(error);
    return true;
  }

  if (type === "escola_anual") {
    const row = await getSub(userId);
    if (row?.last_payment_ref !== session.id) {
      // ainda tem dias pagos (do mensal ou do anual): os 12 meses começam depois deles
      const left = subIsActive(row) && row?.current_period_end ? new Date(row.current_period_end) : now;
      const base = left > now ? left : now;
      const { data: changed, error } = await supabaseAdmin
        .from("student_subscriptions")
        .update({
          plan: "anual",
          status: "active",
          stripe_customer_id: customer ?? row?.stripe_customer_id ?? null,
          stripe_subscription_id: null,
          current_period_end: addYear(base).toISOString(),
          cancel_at_period_end: false,
          last_payment_ref: session.id,
          updated_at: now.toISOString(),
        })
        .eq("user_id", userId)
        // se webhook e retorno do pagamento chegarem juntos, só um soma
        .or(`last_payment_ref.is.null,last_payment_ref.neq.${session.id}`)
        .select("user_id");
      must(error);
      if (!changed?.length && !row) throw new Error("Plano do aluno não encontrado");
      // trocou o mensal pelo anual: encerra a cobrança mensal
      if (changed?.length && row?.stripe_subscription_id) {
        await getStripe().subscriptions.cancel(row.stripe_subscription_id).catch((e) => console.error("escola: cancelar mensal", e));
      }
    }
    await recordPayment({
      user_id: userId,
      kind: "anual",
      description: "Plano anual",
      ref: session.id,
      payment_intent: idOf(session.payment_intent),
      amount_cents: session.amount_total,
    });
    return true;
  }

  if (type === "escola_cartao") {
    // cartão novo: vira o padrão e paga a fatura em aberto, se houver
    const row = await getSub(userId);
    const setupId = idOf(session.setup_intent);
    if (!row?.stripe_subscription_id || !setupId) return true;
    const stripe = getStripe();
    const pm = idOf((await stripe.setupIntents.retrieve(setupId)).payment_method);
    if (!pm) return true;
    await stripe.subscriptions.update(row.stripe_subscription_id, { default_payment_method: pm });
    const open = await stripe.invoices.list({ subscription: row.stripe_subscription_id, status: "open", limit: 5 });
    for (const inv of open.data) {
      if (inv.id) await stripe.invoices.pay(inv.id, { payment_method: pm }).catch(() => null); // recusado: segue pendente
    }
    await syncStudentSub(await stripe.subscriptions.retrieve(row.stripe_subscription_id));
    return true;
  }
  return false;
}

/** Reembolso total feito por você na Stripe: tira o acesso correspondente. */
export async function revokeRefunded(charge: Stripe.Charge) {
  const pi = idOf(charge.payment_intent);
  if (!charge.refunded || !pi) return;
  const { data } = await supabaseAdmin.from("student_payments").select("*").eq("payment_intent", pi).maybeSingle();
  const p = data as (Payment & { refunded_at: string | null }) | null;
  if (!p) return; // pagamento de outro produto do site
  must((await supabaseAdmin.from("student_payments").update({ refunded_at: new Date().toISOString() }).eq("ref", p.ref)).error);
  if (p.kind === "curso") {
    must((await supabaseAdmin.from("course_purchases").delete().eq("stripe_session_id", p.ref)).error);
  } else if (p.kind === "anual") {
    must(
      (
        await supabaseAdmin
          .from("student_subscriptions")
          .update({ status: "canceled", updated_at: new Date().toISOString() })
          .eq("user_id", p.user_id)
          .eq("last_payment_ref", p.ref)
      ).error
    );
  }
}

