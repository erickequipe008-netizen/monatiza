import ThemeArt from "@/components/escola/ThemeArt";
import { themeColor, type SchoolCourse } from "@/lib/school";

type C = Pick<SchoolCourse, "id" | "title" | "cover_url" | "category">;

/** Capa do curso: a imagem enviada ou uma arte única, desenhada a partir do tema. */
export default function Cover({ c, className = "" }: { c: C; className?: string }) {
  if (c.cover_url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.cover_url} alt="" loading="lazy" className={`aspect-square w-full rounded-2xl object-cover ${className}`} />;
  const { bg, fg } = themeColor(c.category);
  return (
    <div
      aria-hidden
      className={`flex aspect-square w-full flex-col overflow-hidden rounded-2xl ${className}`}
      style={{ background: bg, color: fg, containerType: "inline-size" }}
    >
      <span className="esc-display line-clamp-3 p-[8%] pb-[5%]" style={{ fontSize: "clamp(13px, 11cqi, 48px)" }}>
        {c.title}
      </span>
      <ThemeArt theme={c.category} seed={c.id} className="min-h-0 w-full flex-1" />
    </div>
  );
}

/** Capa pequena das listas. */
export function Thumb({ c, className = "h-14 w-14" }: { c: C; className?: string }) {
  if (c.cover_url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.cover_url} alt="" loading="lazy" className={`shrink-0 rounded-xl object-cover ${className}`} />;
  return (
    <span className={`shrink-0 overflow-hidden rounded-xl ${className}`} style={{ background: themeColor(c.category).bg }}>
      <ThemeArt theme={c.category} seed={c.id} className="h-full w-full" />
    </span>
  );
}
