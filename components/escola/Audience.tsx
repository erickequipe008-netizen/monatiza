"use client";

import { useState } from "react";
import Image from "next/image";

const ITEMS = [
  { photo: "dono", title: "Quem empreende", text: "Vendas, finanças e gestão para organizar a empresa e decidir com mais segurança." },
  { photo: "comeco", title: "Quem está começando", text: "Os fundamentos explicados em ordem, sem exigir experiência nem empresa aberta." },
  { photo: "empresa", title: "Quem trabalha em empresa", text: "Inteligência artificial e ferramentas digitais para ganhar tempo e assumir novas funções." },
  { photo: "grupo", title: "Quem busca novos conhecimentos", text: "Assuntos atuais de negócios, tecnologia e saúde, explicados com calma." },
];

/** Para quem é: a foto acompanha a opção escolhida. */
export default function Audience() {
  const [on, setOn] = useState(0);
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.25fr] md:items-center md:gap-16">
      <div>
        <h2 className="mb-7 text-[34px] text-balance md:mb-10 md:text-[52px]">Conhecimento para diferentes caminhos</h2>
        {ITEMS.map((x, i) => (
          <button key={x.title} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} aria-pressed={on === i} className="block w-full border-t border-[#E1E3E1] py-4 text-left">
            <span className={`text-[20px] font-medium transition-colors ${on === i ? "" : "text-[#5F6368]"}`}>{x.title}</span>
            <span className={`grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${on === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <span className="overflow-hidden text-[16px] leading-relaxed text-[#444746]"><span className="block pt-1.5">{x.text}</span></span>
            </span>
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
