import type { Metadata } from "next";
import { schoolFont } from "@/components/escola/font";

export const metadata: Metadata = {
  title: { absolute: "Escola de Negócios" },
  robots: { index: false, follow: false },
};

export default function AlunoLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${schoolFont.className} min-h-screen bg-white text-[#14211D]`}>{children}</div>;
}
