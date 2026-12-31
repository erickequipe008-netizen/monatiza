// Página de venda da capa da Revista Empreende (/capa). Não tem link no portal:
// o endereço é enviado direto ao cliente ou usado em anúncio.
export const CAPA_PATH = "/capa";
export const CAPA_PRICE = 1000;
export const CAPA_PRICE_LABEL = "R$ 1.000";
/** Nome do produto no painel da revista (o mesmo dos pedidos da Kiwify). */
export const CAPA_PRODUCT = "Revista Empreende Brazil";
/** Marca a compra na Stripe para o webhook saber do que se trata. */
export const CAPA_TYPE = "revista_capa";

export const META_PIXEL_ID = "26209477671981123";

export const whatsapp = (text: string) => `https://wa.me/5511970841830?text=${encodeURIComponent(text)}`;
