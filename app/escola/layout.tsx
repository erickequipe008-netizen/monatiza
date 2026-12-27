import { schoolFont } from "@/components/escola/font";

export default function EscolaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${schoolFont} bg-[#FFFFFF] text-[#1F1F1F]`}>{children}</div>;
}
