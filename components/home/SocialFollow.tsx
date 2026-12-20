import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRAND_ICONS } from "@/components/icons/brandIcons";
import { SOCIAL_LINKS, type SocialKey } from "@/lib/social";

/* Cores oficiais das marcas */
export const SOCIAL_STYLE: Record<SocialKey, React.CSSProperties> = {
  instagram: { background: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)" },
  linkedin: { background: "#0A66C2" },
  youtube: { background: "#FF0000" },
  facebook: { background: "#0866FF" },
  whatsapp: { background: "#25D366" },
};

/** Cartão "Siga a Monatiza" com os ícones oficiais das redes. */
export default function SocialFollow() {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold tracking-tight text-zinc-950">
        <span className="h-4 w-1 rounded-full bg-[#dc2626]" aria-hidden="true" />
        Siga a Monatiza
      </h3>
      <div className="grid grid-cols-5 gap-2">
        {SOCIAL_LINKS.map((s) => {
          const icon = BRAND_ICONS[s.key];
          const inner = (
            <>
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-sm transition group-hover:scale-105"
                style={SOCIAL_STYLE[s.key]}
              >
                <svg viewBox={icon.viewBox} width={20} height={20} fill="currentColor" aria-hidden="true">
                  <path d={icon.path} />
                </svg>
              </span>
              <span className="text-[10.5px] text-zinc-500">{s.label}</span>
            </>
          );
          return s.url ? (
            <a
              key={s.key}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Monatiza no ${s.label}`}
              className="group flex flex-col items-center gap-1.5"
            >
              {inner}
            </a>
          ) : (
            <span key={s.key} className="group flex flex-col items-center gap-1.5" title={`${s.label} em breve`}>
              {inner}
            </span>
          );
        })}
      </div>
      <Link
        href="/comunidade"
        className="mt-4 flex items-center justify-center gap-1.5 rounded-full bg-[#f6f6f7] py-2.5 text-[13px] font-semibold text-zinc-800 transition hover:bg-[#ececee]"
      >
        Entre na Comunidade Monatiza <ArrowRight size={14} />
      </Link>
    </section>
  );
}
