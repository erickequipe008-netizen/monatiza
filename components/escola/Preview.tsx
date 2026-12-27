import { Compass, FileText, House, Play, UserRound } from "lucide-react";
import { StudentDrawing } from "@/components/escola/Drawings";
import ThemeArt from "@/components/escola/ThemeArt";
import { SCHOOL_THEMES, themeColor, type SchoolCourse } from "@/lib/school";

/** Item mostrado nas prévias: curso real ou, sem catálogo, o tema. */
export type Sample = { id: number; title: string; category: string | null };
export const samplesOf = (courses: SchoolCourse[]): Sample[] =>
  [...courses.map(({ id, title, category }) => ({ id, title, category })), ...SCHOOL_THEMES.map((t, i) => ({ id: i + 4, title: t as string, category: t as string }))].slice(0, 4);

const Art = ({ s, className }: { s: Sample; className: string }) => (
  <span className={`shrink-0 overflow-hidden ${className}`} style={{ background: themeColor(s.category).bg }}>
    <ThemeArt theme={s.category} seed={s.id} className="h-full w-full" />
  </span>
);

/** Prévia do painel do aluno (computador). Mede tudo pela própria largura. */
export function PanelPreview({ samples, className = "" }: { samples: Sample[]; className?: string }) {
  return (
    <div aria-hidden className={className} style={{ containerType: "inline-size" }}>
      <div className="flex gap-[2.6cqi] rounded-[2.4cqi] bg-white p-[1.6cqi] text-[1.55cqi] leading-tight text-black">
        <div className="flex w-[7cqi] flex-col items-center gap-[3cqi] rounded-[1.6cqi] bg-black py-[2.4cqi] text-white">
          <span className="esc-display text-[3cqi]">EN</span>
          <House className="mt-[1cqi] size-[2.1cqi]" />
          <Compass className="size-[2.1cqi] opacity-60" />
          <UserRound className="size-[2.1cqi] opacity-60" />
        </div>
        <div className="flex-1 pb-[1cqi] pt-[3.4cqi]">
          <div className="relative rounded-[1.4cqi] bg-[#F4F4F6] px-[2.4cqi] py-[2.7cqi]">
            <p className="esc-display text-[3.4cqi]">Olá!</p>
            <p className="mt-[0.4cqi]">Sua próxima aula já está separada.</p>
            <StudentDrawing className="absolute bottom-0 right-[2cqi] h-[13cqi]" />
          </div>
          <div className="mt-[2.2cqi] space-y-[1cqi]">
            {samples.map((s, i) => (
              <div key={s.id} className="flex items-center gap-[1.4cqi] rounded-[1.2cqi] bg-[#F4F4F6] p-[0.8cqi] pr-[1.2cqi]">
                <Art s={s} className="size-[4.4cqi] rounded-[0.8cqi]" />
                <span className="min-w-0 flex-1 truncate font-bold">{s.title}</span>
                <span className="h-[0.7cqi] w-[9cqi] overflow-hidden rounded-full bg-[#DCDCE2]">
                  <span className="block h-full bg-black" style={{ width: `${[70, 45, 20, 0][i]}%` }} />
                </span>
                <span className="rounded-[0.8cqi] bg-black px-[1.6cqi] py-[0.8cqi] font-semibold text-white">Abrir</span>
              </div>
            ))}
          </div>
        </div>
        <div className="w-[24cqi] pt-[3.4cqi]">
          <div className="grid grid-cols-2 gap-[1cqi]">
            {["aulas", "cursos"].map((t) => (
              <div key={t} className="rounded-[1.2cqi] bg-[#F4F4F6] p-[1.3cqi]">
                <span className="block h-[2.6cqi] w-[2.6cqi] rounded-full border-[0.45cqi] border-black border-r-[#DCDCE2]" />
                <span className="mt-[0.8cqi] block text-[1.3cqi]">{t}</span>
              </div>
            ))}
          </div>
          <p className="esc-display mt-[3cqi] text-[2.2cqi]">Sua semana</p>
          <svg viewBox="0 0 240 120" className="mt-[1.4cqi] w-full">
            {[10, 60, 110].map((y) => <line key={y} x2="240" y1={y} y2={y} stroke="#EDEDF1" />)}
            <path d="M8 104C30 104 30 72 46 72S68 46 84 46s22 44 38 44 22-72 38-72 22 24 38 24 18 22 34 22" fill="none" stroke="#000" strokeWidth="3.5" />
            {[[8, 104], [46, 72], [84, 46], [122, 90], [160, 18], [198, 42], [232, 64]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.5" />)}
          </svg>
        </div>
      </div>
    </div>
  );
}

/** Prévia de uma aula no celular. */
export function PhonePreview({ sample, className = "" }: { sample: Sample; className?: string }) {
  const { bg } = themeColor(sample.category);
  return (
    <div aria-hidden className={className} style={{ containerType: "inline-size" }}>
      <div className="overflow-hidden rounded-[13cqi] border-[3cqi] border-[#3A3A41] bg-[#17171A] text-[5.4cqi] text-white">
        <p className="truncate px-[7cqi] pb-[4cqi] pt-[8cqi] font-semibold">{sample.title}</p>
        <div className="relative aspect-video overflow-hidden" style={{ background: bg }}>
          <ThemeArt theme={sample.category} seed={sample.id} className="h-full w-full" />
          <span className="absolute inset-0 m-auto flex size-[20cqi] items-center justify-center rounded-full bg-white text-black">
            <Play className="size-[8cqi]" fill="currentColor" />
          </span>
        </div>
        <div className="space-y-[3cqi] p-[7cqi]">
          <span className="mb-[6cqi] block rounded-[3cqi] bg-white py-[3.6cqi] text-center font-semibold text-black">Próxima aula</span>
          {["Aula 1", "Aula 2", "Material em PDF", "Aula 3"].map((t, i) => (
            <span key={t} className={`flex items-center gap-[4cqi] rounded-[3cqi] px-[4cqi] py-[3.4cqi] ${i === 1 ? "bg-white/12 font-semibold" : "text-white/70"}`}>
              {i === 2 ? <FileText className="size-[6cqi]" /> : <Play className="size-[6cqi]" />}
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
