import { SUPPORT_WHATSAPP } from "@/lib/support";

/**
 * Perfis oficiais da Monatiza. Deixe a URL vazia ("") enquanto o perfil não
 * existir: o ícone aparece, mas sem link.
 */
export const SOCIAL_LINKS = [
  { key: "instagram", label: "Instagram", url: "https://www.instagram.com/monatizabrazil/" },
  { key: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/company/monatiza-brazil/" },
  { key: "youtube", label: "YouTube", url: "" },
  { key: "facebook", label: "Facebook", url: "" },
  { key: "whatsapp", label: "WhatsApp", url: `https://wa.me/${SUPPORT_WHATSAPP}` },
] as const;

export type SocialKey = (typeof SOCIAL_LINKS)[number]["key"];
