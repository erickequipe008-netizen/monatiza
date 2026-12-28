import type { SupabaseClient } from "@supabase/supabase-js";

// ─────────────────────────────────────────────────────────────
// Estado de assinatura do usuário (lido no cliente).
// "isSubscriber" = assinante ATIVO → libera conteúdo premium,
// remove anúncios e dá acesso ao ambiente /app.
// ─────────────────────────────────────────────────────────────
export type SubscriptionStatus = "inactive" | "active" | "past_due" | "canceled";

export interface SubscriptionUser {
  id: string;
  email: string | null;
  name: string | null;
}

export interface SubscriptionState {
  loading: boolean;
  user: SubscriptionUser | null;
  isSubscriber: boolean;
  status: SubscriptionStatus | null;
  plan: string | null;
  periodEnd: string | null;
}

export const EMPTY_SUBSCRIPTION: SubscriptionState = {
  loading: true,
  user: null,
  isSubscriber: false,
  status: null,
  plan: null,
  periodEnd: null,
};

export type SubscriberRow = { status?: string | null; plan?: string | null; current_period_end?: string | null; stripe_subscription_id?: string | null };

// Mesma regra do banco (is_active_subscriber): assinatura paga na Stripe e em dia,
// ou cortesia dada pela Redação. Ter conta grátis no app (plano "free") não conta.
export function isPaidSub(r?: SubscriberRow | null): boolean {
  if (r?.status !== "active" || !r.plan || r.plan === "free") return false;
  if (r.plan !== "cortesia" && !r.stripe_subscription_id) return false;
  return !r.current_period_end || new Date(r.current_period_end).getTime() > Date.now();
}

// Busca a sessão + a linha em `subscribers` e devolve o estado pronto.
export async function fetchSubscription(supabase: SupabaseClient): Promise<SubscriptionState> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) return { ...EMPTY_SUBSCRIPTION, loading: false };

  const u = session.user;
  const user: SubscriptionUser = {
    id: u.id,
    email: u.email ?? null,
    name: (u.user_metadata?.name as string | undefined) ?? null,
  };

  const { data } = await supabase
    .from("subscribers")
    .select("status, plan, current_period_end, stripe_subscription_id")
    .eq("id", u.id)
    .maybeSingle();

  const status = (data?.status ?? null) as SubscriptionStatus | null;
  const periodEnd = (data?.current_period_end as string | null) ?? null;

  return {
    loading: false,
    user,
    isSubscriber: isPaidSub(data),
    status,
    plan: (data?.plan as string | null) ?? null,
    periodEnd,
  };
}
