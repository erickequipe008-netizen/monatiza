import { Google_Sans } from "next/font/google";

/** Letra do quadro de assinatura. Sem preload: só baixa quando o quadro aparece. */
export const plusFont = Google_Sans({ subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false });
