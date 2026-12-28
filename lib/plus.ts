import { brl } from "@/lib/school";

/** MonatizaPlus, em centavos. É daqui que saem o preço mostrado no site e o valor cobrado na Stripe. */
export const PLUS = {
  mensal: { cents: 990, interval: "month", per: "/mês", price: brl(990) },
  anual: { cents: 9958, interval: "year", per: "/ano", price: brl(9958) },
} as const;

export type PlusPlan = keyof typeof PLUS;

/** O que a assinatura inclui, em poucas palavras (telas de pagamento e bloqueio). */
export const PLUS_INCLUDES = ["Portal completo, sem anúncios", "Revistas digitais", "Newsletter no e-mail", "Notícias diárias no WhatsApp"];
