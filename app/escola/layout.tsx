import { schoolFont } from "@/components/escola/font";

export default function EscolaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${schoolFont.className} bg-white text-[#14211D]`}>{children}</div>;
}
