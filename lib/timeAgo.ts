import { toISO } from "@/lib/seo";

export function timeAgo(dateStr?: string) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return "Agora mesmo";
  if (h < 24) return `${h}h atrás`;
  const d = Math.floor(h / 24);
  return `${d}d atrás`;
}

/**
 * Tempo relativo só para o que é recente (menos de 24h): "Agora mesmo", "5h atrás".
 * Mais antigo que isso devolve "" — a capa e a página da matéria não mostram
 * "130d atrás", que não ajuda o leitor.
 */
export function freshTime(dateStr?: string | null) {
  if (!dateStr) return "";
  const t = new Date(toISO(dateStr)).getTime();
  const h = Math.floor((Date.now() - t) / 3_600_000);
  if (h < 0) return "";
  if (h < 1) return "Agora mesmo";
  if (h < 24) return `${h}h atrás`;
  return "";
}
