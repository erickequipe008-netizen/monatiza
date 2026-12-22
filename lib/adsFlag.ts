/**
 * Chave geral dos blocos do Google AdSense (NEXT_PUBLIC_ADS_ENABLED).
 * Padrão: DESLIGADO — nenhum espaço de anúncio aparece (nem o rótulo
 * "Publicidade", nem área vazia). O script e a verificação do AdSense
 * continuam no site (components/ads/AdScripts.tsx).
 * Para ligar: NEXT_PUBLIC_ADS_ENABLED=true nas variáveis da Vercel + novo deploy.
 * Anúncios comerciais próprios (painel → Publicidade) não dependem desta chave.
 */
export const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";
