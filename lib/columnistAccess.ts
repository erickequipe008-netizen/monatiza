import { supabaseAdmin } from "@/lib/supabase/admin";

export type PlanStatus = "none" | "pending" | "active" | "past_due" | "canceled";

/** Situação do plano de colunista (servidor). "none" = nunca iniciou um plano. */
export async function columnistPlanStatus(userId: string): Promise<PlanStatus> {
  const { data } = await supabaseAdmin.from("columnist_plans").select("status").eq("user_id", userId).maybeSingle();
  const s = (data?.status as PlanStatus | undefined) ?? "none";
  return ["pending", "active", "past_due", "canceled"].includes(s) ? s : "none";
}

/** Plano com pagamento em atraso ou cancelado: painel travado. */
export const isLocked = (s: PlanStatus) => s === "past_due" || s === "canceled";
