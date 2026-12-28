import Link from "next/link";
import { ChevronRight } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, buildTrail, type Crumb } from "@/lib/breadcrumbs";

/**
 * Trilha de navegação. O que aparece na tela e o que vai para o Google saem da
 * mesma lista. Use uma por página, sem o "Início" (entra sozinho); o último
 * item é a página atual.
 */
export default function Breadcrumbs({ items, dark = false }: { items: (Crumb | null)[]; dark?: boolean }) {
  const trail = buildTrail(items);
  const last = trail.length - 1;
  if (last < 1) return null; // o Google exige pelo menos dois níveis
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(trail)} />
      <nav aria-label="Você está em" className={`border-b ${dark ? "border-white/10 bg-[#07070a]" : "border-zinc-100 bg-white"}`}>
        <ol className="mx-auto flex h-[42px] max-w-[1280px] items-center gap-1.5 px-4 text-[12px]">
          {trail.map((c, i) => (
            <li key={c.path} className={`flex items-center gap-1.5 ${i === last ? "min-w-0" : "shrink-0"}`}>
              {i > 0 && <ChevronRight size={12} aria-hidden className={`shrink-0 ${dark ? "text-zinc-600" : "text-zinc-300"}`} />}
              {i === last ? (
                <span aria-current="page" className={`truncate font-medium ${dark ? "text-zinc-200" : "text-zinc-700"}`}>{c.name}</span>
              ) : (
                <Link
                  href={c.path}
                  className={`py-2 transition-colors ${i > 0 ? "font-semibold text-[#dc2626] hover:underline" : dark ? "font-medium text-zinc-400 hover:text-white" : "font-medium text-zinc-500 hover:text-zinc-900"}`}
                >
                  {c.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
