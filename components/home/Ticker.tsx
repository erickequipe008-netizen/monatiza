"use client";

import Link from "next/link";

interface Article {
  id: string;
  slug: string;
  title: string;
  category: string;
}

interface TickerProps {
  dark: boolean;
  articles: Article[];
}

/** Faixa "Agora" com as últimas manchetes rolando. Pausa ao passar o mouse. */
export function Ticker({ articles }: TickerProps) {
  if (articles.length === 0) return null;
  return (
    <div className="group/ticker mt-6 flex items-stretch overflow-hidden rounded-xl bg-[#1b1b1b]">
      <span className="z-10 flex shrink-0 items-center gap-2 bg-[#dc2626] px-3.5 text-[11px] font-black uppercase tracking-[0.16em] text-white md:px-4">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
        Agora
      </span>
      <div className="min-w-0 flex-1 overflow-hidden whitespace-nowrap">
        <div
          className="flex w-max gap-12 py-3 text-[13px] font-medium text-white group-hover/ticker:[animation-play-state:paused]"
          style={{ animation: "marquee 42s linear infinite" }}
        >
          {[...articles, ...articles].map((item, i) => (
            <Link
              href={`/noticia/${item.slug}`}
              key={`${item.id}-${i}`}
              className="flex shrink-0 items-center gap-2.5 transition-colors hover:text-red-300"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">{item.category}</span>
              <span>{item.title}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
