"use client";

import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { plural, type Featured } from "@/lib/school";

const KIND: Record<string, string> = { pdf: "Leitura", texto: "Leitura", audio: "Áudio" };

/** O acompanhamento de progresso, para experimentar: marcar uma aula muda a barra, como no painel. */
export default function TryProgress({ f }: { f: Featured }) {
  const [done, setDone] = useState<number[]>([]);
  const m = f.modules[0];
  const pct = Math.floor((done.length / f.course.lessons) * 100);
  return (
    <div className="rounded-[28px] bg-[#F0F4F9] p-5 md:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-[19px] font-medium leading-snug md:text-[21px]">{f.course.title}</h3>
        <span className="text-[17px] tabular-nums" aria-live="polite">{pct}%</span>
      </div>
      <div role="progressbar" aria-label="Progresso do curso" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-4 h-2 overflow-hidden rounded-full bg-[#D5DCE5]">
        <div className="h-full rounded-full bg-[#0B57D0] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-6 rounded-2xl bg-white p-2">
        <p className="px-4 pb-2 pt-3 text-[17px] font-medium">{m.title}<span className="block text-[14px] font-normal text-[#5F6368]">{done.length} de {plural(m.lessons.length, "aula", "aulas")}</span></p>
        {m.lessons.map((l) => {
          const on = done.includes(l.id);
          return (
            <button key={l.id} aria-pressed={on} onClick={() => setDone(on ? done.filter((x) => x !== l.id) : [...done, l.id])} className="flex min-h-14 w-full items-center gap-3.5 rounded-xl px-4 py-3 text-left text-[16px] leading-snug hover:bg-[#F0F4F9]">
              {on ? <CheckCircle2 size={22} className="shrink-0 text-[#0B57D0]" /> : <Circle size={22} className="shrink-0 text-[#9AA0A6]" />}
              <span className="flex-1">{l.title}</span>
              <span className="text-[14px] text-[#5F6368]">{l.minutes ? `${l.minutes} min` : KIND[l.kind] ?? "Vídeo"}</span>
            </button>
          );
        })}
      </div>
      {f.modules.length > 1 && <ul className="mt-2 space-y-2">{f.modules.slice(1, 5).map((x) => <li key={x.id} className="rounded-2xl bg-white px-6 py-4 text-[16px] font-medium">{x.title}</li>)}</ul>}
      <p className="mt-5 text-[15px] text-[#444746]">Marque uma aula para ver o progresso mudar, como no painel.</p>
    </div>
  );
}
