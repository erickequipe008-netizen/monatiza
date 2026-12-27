import Image from "next/image";
import { themePhoto, type SchoolCourse } from "@/lib/school";

type C = Pick<SchoolCourse, "id" | "cover_url" | "category">;

/** Capa do curso: a imagem enviada no admin ou uma foto do tema. */
export default function Cover({ c, className = "", sizes = "(min-width: 768px) 300px, 50vw" }: { c: C; className?: string; sizes?: string }) {
  return (
    <span className={`relative block overflow-hidden bg-[#F0F4F9] ${className || "aspect-square w-full rounded-[24px]"}`}>
      {c.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.cover_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Image src={themePhoto(c.category, c.id)} alt="" fill sizes={sizes} className="object-cover" />
      )}
    </span>
  );
}

/** Capa pequena das listas. */
export const Thumb = ({ c, className = "h-12 w-12" }: { c: C; className?: string }) => (
  <Cover c={c} sizes="96px" className={`shrink-0 rounded-xl ${className}`} />
);
