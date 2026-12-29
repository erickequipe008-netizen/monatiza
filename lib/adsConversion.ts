import { supabase } from "@/lib/supabase/client";

/** Conversão "Assinatura Colunista" do Google Ads. */
const COLUMNIST_CONVERSION = "AW-17289605133/jtFYCIybxtIdEI3gqbRA";

/**
 * Volta do pagamento do plano de colunista: avisa o Google Ads uma única vez e só
 * com o pagamento confirmado na Stripe (o Pix pode levar alguns instantes).
 */
export async function trackColumnistPayment(): Promise<void> {
  const url = new URL(window.location.href);
  const id = url.searchParams.get("sessao");
  if (!id) return;
  url.searchParams.delete("sessao");
  window.history.replaceState(window.history.state, "", url.pathname + url.search);

  for (let i = 0; i < 10; i++) {
    const { data } = await supabase.auth.getSession();
    const res = await fetch("/api/colunista/confirmar", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({ session_id: id }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { paid?: boolean; value?: number } | null;
    if (json?.paid) {
      const gtag = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
      gtag?.("event", "conversion", { send_to: COLUMNIST_CONVERSION, value: json.value, currency: "BRL", transaction_id: id });
      return;
    }
    if (res && res.status >= 400 && res.status < 500) return;
    await new Promise((r) => setTimeout(r, 3000));
  }
}
