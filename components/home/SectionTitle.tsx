import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Cabeçalho padrão das seções da capa: barra vermelha + título + "Ver mais"
 * em pílula. Mantém todas as seções com o mesmo alinhamento e espaçamento.
 */
export function SectionTitle({
  title,
  href,
  linkLabel = "Ver mais",
  subtitle,
  id,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  subtitle?: string;
  id?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 border-t border-zinc-200 pt-5 md:mb-7">
      <div className="min-w-0">
        <h2 id={id} className="flex items-center gap-2.5 text-[20px] font-black leading-none tracking-tight text-zinc-950 md:text-[24px]">
          <span className="h-[18px] w-1 shrink-0 rounded-full bg-[#dc2626] md:h-[22px]" aria-hidden="true" />
          {title}
        </h2>
        {subtitle && <p className="mt-2 text-[13px] text-zinc-500 md:text-sm">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-3.5 py-1.5 text-[12px] font-semibold text-zinc-700 transition hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
        >
          {linkLabel} <ArrowRight size={13} />
        </Link>
      )}
    </div>
  );
}
