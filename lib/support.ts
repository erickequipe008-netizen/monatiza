// Contatos de suporte ao colunista — fonte única para o painel e páginas públicas.
export const SUPPORT_PHONE_DISPLAY = "(11) 9223-3520";
export const SUPPORT_WHATSAPP = "551192233520"; // formato internacional para wa.me
export const SUPPORT_EMAIL = "contato@monatiza.com";

export const supportWhatsAppUrl = (text = "Olá! Sou colunista da Monatiza e preciso de suporte.") =>
  `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
