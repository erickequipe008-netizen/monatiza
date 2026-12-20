// ─────────────────────────────────────────────────────────────
// Configuração central do Google AdSense
// ─────────────────────────────────────────────────────────────
// O ID do editor (publisher) já está ativo no site.
export const ADSENSE_CLIENT = "ca-pub-2575495674688917";

// Espaços de anúncio reservados pelo layout do portal.
// 👉 Crie cada "bloco de anúncio" no painel do AdSense
//    (https://www.google.com/adsense → Anúncios → Por bloco de anúncios)
//    e cole aqui o número do slot (data-ad-slot). Ex.: "1234567890".
//
// Enquanto o slot estiver vazio, o espaço fica reservado no layout
// (visível apenas em desenvolvimento) e NÃO aparece nenhuma caixa
// vazia em produção — assim o site nunca fica "solto" ou quebrado.
export const AD_SLOTS = {
  homeTop: "3964267790",    // "Bloco 3 anuncio horizontal" — faixa cinza do topo da home
  homeInFeed: "3964267790", // mesmo bloco horizontal nas faixas do meio da home (trocar se vier um bloco próprio)
  homeSidebar1: "5958528244", // "bloco 01 - lateral Monatiza" (lateral da home, 1º espaço)
  homeSidebar2: "5328807008", // "Bloco de anuncio 02 - lado monatiza" (lateral da home, 2º espaço)
  articleInline: "3964267790",  // dentro do corpo da matéria (bloco horizontal)
  articleSidebar: "5958528244", // lateral direita da matéria (bloco 01 - lateral)
  articleSidebar2: "5328807008", // coluna esquerda / 2º espaço da lateral (bloco 02 - lado)
  articleBottom: "3964267790",  // fim da matéria, antes dos relacionados (bloco horizontal)
  categoryTop: "",    // topo das páginas de categoria
} as const;

export type AdPlacement = keyof typeof AD_SLOTS;
