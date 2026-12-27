import type { Metadata } from "next";
import { schoolFont } from "@/components/escola/font";

export const metadata: Metadata = {
  title: { absolute: "Escola de Negócios" },
  robots: { index: false, follow: false },
};

export default function AlunoLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${schoolFont} min-h-screen bg-[#FFFFFF] text-[#1F1F1F]`}>{children}</div>;
}
