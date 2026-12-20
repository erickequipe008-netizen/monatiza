"use client";

import Link from "next/link";
import { Clock3 } from "lucide-react";
import { freshTime } from "@/lib/timeAgo";
import { SectionTitle } from "@/components/home/SectionTitle";

interface Article {
  id: string;
  slug: string;
  title: string;
  category: string;
  image_url?: string;
  created_at?: string;
}

interface ArticleGridProps {
  dark: boolean;
  articles: Article[];
}

export function ArticleGrid({ articles }: ArticleGridProps) {
  if (articles.length === 0) return null;
  return (
    <section className="mt-12 md:mt-14">
      <SectionTitle title="Últimas notícias" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
        {articles.map((item) => (
          <Link href={`/noticia/${item.slug}`} key={item.id} className="group flex flex-col">
            {item.image_url && (
              <div className="relative mb-3 w-full overflow-hidden rounded-xl bg-zinc-100" style={{ aspectRatio: "4/3" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image_url} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
            )}
            <span className="text-[10px] font-black uppercase tracking-widest text-red-600 md:text-[11px]">{item.category}</span>
            <h3 className="mt-1 line-clamp-3 text-[14px] font-bold leading-[1.3] text-zinc-950 transition-colors group-hover:text-red-600 md:text-[16px]">
              {item.title}
            </h3>
            {freshTime(item.created_at) && (
              <span className="mt-2 flex items-center gap-1 text-[11px] text-zinc-400">
                <Clock3 size={11} /> {freshTime(item.created_at)}
              </span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
