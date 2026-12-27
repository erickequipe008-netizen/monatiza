import type { Metadata } from "next";
import { schoolFont } from "@/components/escola/font";

export const metadata: Metadata = {
  title: { absolute: "Escola de Negócios" },
  robots: { index: false, follow: false },
};

export default function AlunoLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${schoolFont} min-h-screen bg-[#F0F0F3] text-[#000000]`}>{children}</div>;
}
