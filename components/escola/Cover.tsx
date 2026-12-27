import { themeColor, type SchoolCourse } from "@/lib/school";

/** Capa do curso: a imagem enviada ou uma capa tipográfica na cor do tema. */
export default function Cover({ c, className = "" }: { c: Pick<SchoolCourse, "title" | "cover_url" | "category">; className?: string }) {
  const { bg, fg } = themeColor(c.category);
  if (c.cover_url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.cover_url} alt="" loading="lazy" className={`aspect-square w-full rounded-md object-cover ${className}`} />;
  return (
    <div
      aria-hidden
      className={`flex aspect-square w-full items-end overflow-hidden rounded-md p-[9%] ${className}`}
      style={{ background: bg, color: fg, containerType: "inline-size" }}
    >
      <span className="line-clamp-5 font-bold leading-[1.02] tracking-[-0.02em]" style={{ fontSize: "clamp(12px, 13cqi, 44px)" }}>
        {c.title}
      </span>
    </div>
  );
}
