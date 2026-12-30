import type { Metadata } from "next";
import AutoRefresh from "@/components/capa/AutoRefresh";
import PurchaseEvent from "@/components/capa/PurchaseEvent";
import { CAPA_PATH, CAPA_TYPE, whatsapp } from "@/lib/capa";
import { fulfillCapaSession } from "@/lib/capaServer";
import { getStripe } from "@/lib/stripe";
import s from "../capa.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "Pedido da Revista Empreende" },
  robots: { index: false, follow: false },
  // o endereço leva o número do pagamento: não repassar a outros sites
  referrer: "no-referrer",
};

type State =
  | { kind: "paid"; token: string; email: string; value: number; id: string }
  | { kind: "waiting" }
  | { kind: "failed" }
  | { kind: "missing" };

async function load(id: unknown): Promise<State> {
  if (typeof id !== "string" || !id.startsWith("cs_")) return { kind: "missing" };
  let paid = false;
  try {
    const session = await getStripe().checkout.sessions.retrieve(id);
    if (session.metadata?.type !== CAPA_TYPE) return { kind: "missing" };
    paid = session.payment_status === "paid";
    // Garante o pedido mesmo se o aviso da Stripe atrasar; o webhook faz o mesmo sem duplicar.
    const token = await fulfillCapaSession(session);
    if (token) return { kind: "paid", token, email: session.customer_details?.email ?? "", value: (session.amount_total ?? 0) / 100, id };
    return session.status === "complete" ? { kind: "waiting" } : { kind: "missing" };
  } catch (e) {
    console.error("capa obrigado:", e instanceof Error ? e.message : e);
    return { kind: paid ? "failed" : "missing" };
  }
}

export default async function Obrigado({ searchParams }: { searchParams: Promise<{ sessao?: string | string[] }> }) {
  const r = await load((await searchParams).sessao);
  const help = whatsapp("Olá! Fiz o pagamento da capa da Revista Empreende e preciso de ajuda.");

  return (
    <main className={s.thanks}>
      <span className={s.brand}>Empreende</span>
      {r.kind === "paid" ? (
        <>
          <PurchaseEvent id={r.id} value={r.value} />
          <h1 className={s.h2}>Pagamento confirmado</h1>
          <p className={s.body}>
            Agora preencha o formulário para a equipe começar a sua matéria. Também enviamos o link para <b>{r.email}</b>.
          </p>
          <a href={`/editorial/revista/formulario/${r.token}`} className={s.buy}>
            Preencher o formulário
          </a>
          <p className={s.body}>
            Depois, envie a foto da capa pelo{" "}
            <a href={whatsapp("Olá! Participei da Revista Empreende e vou enviar a foto da minha capa.")} target="_blank" rel="noopener noreferrer">
              WhatsApp da redação
            </a>
            .
          </p>
        </>
      ) : r.kind === "waiting" ? (
        <>
          <AutoRefresh />
          <h1 className={s.h2}>Aguardando a confirmação do pagamento</h1>
          <p className={s.body}>
            O Pix confirma em instantes e o boleto em até alguns dias úteis. Esta página se atualiza sozinha, e o link do formulário também chega no seu
            e-mail.
          </p>
        </>
      ) : r.kind === "failed" ? (
        <>
          <AutoRefresh />
          <h1 className={s.h2}>Pagamento recebido, pedido em registro</h1>
          <p className={s.body}>
            Seu pagamento foi aprovado e não precisa ser refeito. O registro do pedido está demorando mais que o normal: mantenha esta página aberta
            ou{" "}
            <a href={help} target="_blank" rel="noopener noreferrer">
              fale conosco no WhatsApp
            </a>
            .
          </p>
        </>
      ) : (
        <>
          <h1 className={s.h2}>Pagamento não localizado</h1>
          <p className={s.body}>
            Se você acabou de pagar, recarregue a página em alguns instantes. O link do formulário também chega no seu e-mail. Se precisar,{" "}
            <a href={help} target="_blank" rel="noopener noreferrer">
              fale conosco no WhatsApp
            </a>
            .
          </p>
          <a href={CAPA_PATH} className={s.textLink}>
            Voltar à página da revista
          </a>
        </>
      )}
    </main>
  );
}
