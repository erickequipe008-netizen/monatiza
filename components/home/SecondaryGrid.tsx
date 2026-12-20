"use client";

import Link from "next/link";
import { SectionTitle } from "@/components/home/SectionTitle";

interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  category: string;
  image_url?: string;
}

interface SecondaryGridProps {
  dark: boolean;
  articles: Article[];
}

export function SecondaryGrid({ articles }: SecondaryGridProps) {
  if (articles.length === 0) return null;
  return (
    <section className="mt-12 md:mt-14">
      <SectionTitle title="Em destaque" />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-7">
        {articles.map((item) => (
          <Link href={`/noticia/${item.slug}`} key={item.id} className="group flex flex-col">
            {item.image_url && (
              <div className="relative mb-4 w-full overflow-hidden rounded-xl bg-zinc-100" style={{ aspectRatio: "16/9" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image_url} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
            )}
            <span className="text-[11px] font-black uppercase tracking-widest text-red-600">{item.category}</span>
            <h3 className="mt-1.5 text-[18px] font-bold leading-[1.25] text-zinc-950 transition-colors group-hover:text-red-600">
              {item.title}
            </h3>
            {item.excerpt && <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-zinc-500">{item.excerpt}</p>}
          </Link>
        ))}
      </div>
    </section>
  );
}
