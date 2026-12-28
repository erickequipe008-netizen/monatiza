"use client";

import { useState } from "react";
import Image from "next/image";

const ITEMS = [
  { photo: "dono", title: "Empreendedores e proprietários de empresas" },
  { photo: "empresa", title: "Profissionais de diferentes áreas" },
  { photo: "comeco", title: "Pessoas em início de carreira" },
  { photo: "grupo", title: "Interessados em tecnologia e novos conhecimentos" },
];

/** Para quem é: a foto acompanha a opção escolhida. */
export default function Audience() {
  const [on, setOn] = useState(0);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.25fr] md:items-center md:gap-16">
      <div>
        <h2 className="mb-7 text-[34px] text-balance md:mb-10 md:text-[52px]">Conhecimento para diferentes momentos profissionais.</h2>
        {ITEMS.map((x, i) => (
          <button key={x.title} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} aria-pressed={on === i} className="block w-full border-t border-[#E1E3E1] py-5 text-left">
            <span className={`block text-[19px] font-medium leading-snug transition-colors ${on === i ? "" : "text-[#5F6368]"}`}>{x.title}</span>
          </button>
        ))}
      </div>
      <div className="relative order-first aspect-[4/3] overflow-hidden rounded-[32px] md:order-none md:aspect-[5/5.2]">
        {ITEMS.map((x, i) => (
          <Image key={x.photo} src={`/escola/${x.photo}.jpg`} alt="" fill sizes="(min-width: 768px) 620px, 100vw" className={`object-cover transition-opacity duration-500 ${on === i ? "" : "opacity-0"}`} />
        ))}
      </div>
    </div>
  );
}
