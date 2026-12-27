import Link from "next/link";
import { LEVELS, type Level } from "@/lib/lmsCore";
import { plural, type StudentTrack } from "@/lib/school";

/** Lista de trilhas do aluno, com o progresso de cada uma. */
export default function Tracks({ tracks }: { tracks: StudentTrack[] }) {
  return (
    <ul className="mt-3 grid gap-3 sm:grid-cols-2">
      {tracks.map((t) => (
        <li key={t.id}>
          <Link href={`/aluno/trilha/${t.id}`} className="block rounded-2xl bg-[#F0F4F9] p-4 transition-colors hover:bg-[#E1E8F0]">
            <span className="block text-[15px] font-medium leading-snug">{t.title}</span>
            <span className="mt-1 block text-[13px] text-[#5F6368]">{[plural(t.items.length, "etapa", "etapas"), t.level && LEVELS[t.level as Level]].filter(Boolean).join(", ")}</span>
            <span className="mt-3 flex items-center gap-2.5 text-[12px] text-[#5F6368]">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-[#0B57D0]" style={{ width: `${t.pct}%` }} /></span>
              {t.pct}%
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
