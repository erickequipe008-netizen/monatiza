import { brl } from "@/lib/school";

/** MonatizaPlus, em centavos. É daqui que saem o preço mostrado no site e o valor cobrado na Stripe. */
export const PLUS = {
  mensal: { cents: 990, interval: "month", per: "/mês", price: brl(990) },
  anual: { cents: 9958, interval: "year", per: "/ano", price: brl(9958) },
} as const;

export type PlusPlan = keyof typeof PLUS;

/** Economia do anual em relação a 12 meses do mensal. */
export const PLUS_SAVING = `Economize ${Math.round((1 - PLUS.anual.cents / (PLUS.mensal.cents * 12)) * 100)}%`;
