import { Baloo_2, Instrument_Sans } from "next/font/google";

// Títulos e texto da Escola de Negócios: site e painel do aluno.
const display = Baloo_2({ subsets: ["latin"], weight: ["800"], display: "swap", variable: "--escola-display" });
const text = Instrument_Sans({ subsets: ["latin"], display: "swap" });

export const schoolFont = `escola ${display.variable} ${text.className}`;
