import { createHash, timingSafeEqual } from "crypto";

/** Compara segredos sem revelar, pelo tempo de resposta, quanto do valor está certo. */
export function safeEqual(a: unknown, b: unknown): boolean {
  if (typeof a !== "string" || typeof b !== "string" || !b) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}
