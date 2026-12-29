import type Stripe from "stripe";
import { COLUMNIST_PLANS } from "@/lib/columnist";
import type { PlanStatus } from "@/lib/columnistAccess";
import { getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Regras do plano de colunista:
 *  - em dia: painel, cursos e créditos liberados;
 *  - pagamento atrasado: tudo trancado, inclusive os créditos que sobraram; o saldo
 *    fica guardado e volta quando o pagamento cair;
 *  - cancelado: tudo trancado; só volta com uma NOVA assinatura, nos planos e preços
 *    atuais, e aí o saldo guardado volta junto;
 *  - quem assinou um plano antigo mantém preço e créditos enquanto não cancelar.
 */

/** Situação da assinatura na Stripe → situação do plano no site. */
export function planStatusOf(sub: Pick<Stripe.Subscription, "status">): PlanStatus {
  if (sub.status === "active" || sub.status === "trialing") return "active";
  if (sub.status === "past_due" || sub.status === "unpaid" || sub.status === "paused") return "past_due";
  if (sub.status === "incomplete") return "pending"; // 1º pagamento em processamento (ex.: Pix)
  return "canceled";
}

/**
 * Copia para o banco a situação que está na Stripe AGORA. Os avisos podem chegar
 * fora de ordem; por isso consulta em vez de confiar no conteúdo do aviso.
 */
export async function syncColumnistSub(subId: string): Promise<PlanStatus> {
  let status: PlanStatus;
  try {
    status = planStatusOf(await getStripe().subscriptions.retrieve(subId));
  } catch (e) {
    if ((e as { code?: string }).code !== "resource_missing") throw e;
    status = "canceled"; // não existe mais na Stripe
  }
  const { error } = await supabaseAdmin
    .from("columnist_plans")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("stripe_subscription_id", subId);
  if (error) throw new Error(error.message);
  return status;
}

/** Registra o pagamento e soma os créditos. O mesmo pagamento nunca soma duas vezes. */
export async function creditOnce(userId: string, credits: number, paymentRef: string, amountPaid: number): Promise<boolean> {
  if (!(credits > 0)) return false;
  const { data: done, error: readErr } = await supabaseAdmin.from("credit_transactions").select("id").eq("stripe_payment_id", paymentRef).limit(1);
  if (readErr) throw new Error(readErr.message);
  if (done?.length) return false;

  // grava o pagamento antes de somar: se dois avisos chegarem juntos, o índice único barra o segundo
  const { error: insErr } = await supabaseAdmin.from("credit_transactions").insert({
    journalist_id: userId,
    stripe_payment_id: paymentRef,
    amount_paid: amountPaid,
    credits_added: credits,
    status: "concluido",
  });
  if (insErr) {
    if (insErr.code === "23505") return false;
    throw new Error(insErr.message);
  }
  const { error } = await supabaseAdmin.rpc("add_journalist_credits", { p_journalist: userId, p_credits: credits });
  if (error) {
    // desfaz o registro para a Stripe tentar de novo
    await supabaseAdmin.from("credit_transactions").delete().eq("stripe_payment_id", paymentRef);
    throw new Error(error.message);
  }
  return true;
}

const touchCredited = (userId: string) =>
  supabaseAdmin.from("columnist_plans").update({ last_credited_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("user_id", userId);

/** Assinatura paga pela primeira vez (ou de novo, depois de cancelar): vale o plano atual. */
export async function activateColumnist(session: Stripe.Checkout.Session, userId: string): Promise<number | null> {
  const plan = COLUMNIST_PLANS[parseInt(session.metadata?.plan || "0", 10)];
  if (!plan) return null;
  const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? null;
  const { error } = await supabaseAdmin.from("columnist_plans").upsert(
    {
      user_id: userId,
      status: "active",
      plan: plan.id,
      monthly_credits: plan.credits,
      stripe_customer_id: typeof session.customer === "string" ? session.customer : session.customer?.id ?? null,
      stripe_subscription_id: subId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) throw new Error(error.message);
  const first = await creditOnce(userId, plan.credits, session.id, (session.amount_total ?? 0) / 100);
  if (first) await touchCredited(userId);
  // aviso reenviado muito depois: a assinatura pode já ter mudado
  if (subId) await syncColumnistSub(subId);
  return first ? plan.id : null;
}

/** Mensalidade paga: repõe os créditos do plano que a pessoa assinou (inclusive os antigos). */
export async function renewColumnist(sub: Stripe.Subscription, invoice: Stripe.Invoice): Promise<void> {
  const userId = sub.metadata?.user_id;
  if (!userId) return;
  const { data: row, error } = await supabaseAdmin.from("columnist_plans").select("monthly_credits, stripe_subscription_id").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  const own = row?.stripe_subscription_id === sub.id ? Number(row.monthly_credits) : 0;
  const credits = own || COLUMNIST_PLANS[parseInt(sub.metadata.plan || "0", 10)]?.credits || 0;
  if (await creditOnce(userId, credits, invoice.id ?? sub.id, (invoice.amount_paid ?? 0) / 100)) await touchCredited(userId);
}
