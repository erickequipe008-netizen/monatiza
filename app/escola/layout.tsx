import { schoolFont } from "@/components/escola/font";

export default function EscolaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${schoolFont} bg-[#F0F0F3] text-[#000000]`}>{children}</div>;
}
