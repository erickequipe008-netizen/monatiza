import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MagazinePublic } from "@/types/magazine";

type Props = {
  magazines: MagazinePublic[];
  dark?: boolean;
};

const GRAD = "linear-gradient(100deg,#e0263b 0%,#ef5a3c 45%,#f0a43c 100%)";

/**
 * Edições Monatiza — mesmo padrão visual da página /colunistas:
 * faixa cinza-clara de ponta a ponta, rótulo em gradiente, título centralizado,
 * cartões brancos arredondados e botão em pílula.
 */
export function MagazinesShowcase({ magazines }: Props) {
  if (!magazines || magazines.length === 0) return null;

  return (
    <section aria-labelledby="edicoes-monatiza" className="w-full bg-[#f6f6f7] py-14 md:py-20">
      <div className="mx-auto max-w-[1280px] px-4">
        <div className="mx-auto max-w-[640px] text-center">
          <span
            className="inline-block text-[13px] font-semibold tracking-[0.02em]"
            style={{ background: GRAD, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
          >
            Revista Monatiza
          </span>
          <h2
            id="edicoes-monatiza"
            className="mt-3 text-[28px] font-medium leading-[1.12] tracking-[-0.03em] text-[#1b1b1d] md:text-[40px]"
          >
            Edições Monatiza
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#55565c] md:text-[17px]">
            Nossas revistas e edições especiais, com as histórias que movimentam o Brasil.
          </p>
        </div>

        <div
          className="scrollbar-hide -mx-4 mt-10 snap-x snap-mandatory overflow-x-auto px-4 pb-4 md:mt-12 md:gap-5"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {/* w-max + mx-auto: centraliza quando cabe, rola quando não cabe */}
          <div className="mx-auto flex w-max gap-4 md:gap-5">
          {magazines.map((m) => (
            <Link
              key={m.id}
              href={`/revista/${m.slug}`}
              aria-label={`Abrir revista ${m.title}`}
              className="group block w-[200px] shrink-0 snap-start rounded-3xl bg-white p-3 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(20,20,25,.35)] sm:w-[220px] lg:w-[236px]"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-zinc-100">
                {m.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.cover_url}
                    alt={`Capa da revista ${m.title}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-4 text-center">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{m.title}</span>
                  </div>
                )}
                {m.edition && (
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#1b1b1d] backdrop-blur-sm">
                    Ed. {m.edition}
                  </span>
                )}
              </div>

              <div className="px-1.5 pb-1.5 pt-3.5">
                {m.category && (
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#e0263b]">{m.category}</span>
                )}
                <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#1b1b1d]">
                  {m.title}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[#55565c] transition group-hover:text-[#1b1b1d]">
                  Ler edição <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/revista"
            className="inline-flex items-center gap-2 rounded-full bg-[#1b1b1d] px-6 py-3 text-[14px] font-medium text-white transition hover:bg-black"
          >
            Ver todas as edições <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
