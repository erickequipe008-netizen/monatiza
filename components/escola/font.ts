import { Google_Sans } from "next/font/google";

/** Letra da Escola de Negócios: site e painel do aluno. */
const text = Google_Sans({ subsets: ["latin"], display: "swap", adjustFontFallback: false });
export const schoolFont = `escola ${text.className}`;
