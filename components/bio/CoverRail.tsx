"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { BioCover } from "@/lib/bio";
import s from "@/app/bio/bio.module.css";

const COPIES = 5;
const MIDDLE = 2;

/** Anda uma capa para o lado. */
function move(el: HTMLElement | null, d: number) {
  if (!el) return;
  const [a, b] = el.children as HTMLCollectionOf<HTMLElement>;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollBy({ left: d * (b.offsetLeft - a.offsetLeft), behavior: calm ? "auto" : "smooth" });
}

/**
 * Capas em 3D com rolagem sem fim: a lista é repetida e, quando a rolagem para, volta
 * para a cópia do meio no mesmo ponto, sem ninguém perceber. Leitor de tela e teclado
 * veem uma cópia só.
 */
export default function CoverRail({ covers }: { covers: BioCover[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const auto = useRef(true);
  const n = covers.length;

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = new AbortController();
    const on = { signal: off.signal, passive: true } as const;
    const items = [...el.children] as HTMLElement[];

    const turn = () => {
      const mid = el.scrollLeft + el.clientWidth / 2;
      const w = items[0].offsetWidth;
      for (const li of items) {
        const raw = (li.offsetLeft + w / 2 - mid) / w;
        const d = calm ? 0 : Math.max(-2, Math.min(2, raw));
        li.style.setProperty("--d", d.toFixed(3));
        li.style.setProperty("--a", Math.abs(d).toFixed(3));
        li.style.zIndex = String(10 - Math.round(Math.abs(d) * 3));
      }
    };
    /** Volta à cópia do meio, mantendo a mesma capa na frente. */
    const recenter = () => {
      const set = items[n].offsetLeft - items[0].offsetLeft;
      const jump = (MIDDLE - Math.floor((el.scrollLeft + 2) / set)) * set;
      if (jump) el.scrollTo({ left: el.scrollLeft + jump, behavior: "instant" });
      turn();
    };

    let queued = false;
    let idle = 0;
    el.addEventListener(
      "scroll",
      () => {
        if (!queued)
          requestAnimationFrame(() => {
            queued = false;
            turn();
          });
        queued = true;
        clearTimeout(idle);
        // com o dedo na tela o salto interromperia o gesto: espera a rolagem parar
        idle = window.setTimeout(recenter, 160);
        const end = el.scrollWidth - el.clientWidth;
        if (el.scrollLeft < 4 || el.scrollLeft > end - 4) recenter();
      },
      on
    );
    addEventListener("resize", recenter, on);
    const stop = () => void (auto.current = false);
    for (const e of ["pointerdown", "wheel", "keydown", "focusin"]) el.addEventListener(e, stop, on);
    recenter();

    let seen = false;
    const io = new IntersectionObserver((e) => void (seen = e[0].isIntersecting), { threshold: 0.5 });
    io.observe(el);
    const t = calm ? 0 : window.setInterval(() => seen && auto.current && !document.hidden && !el.matches(":hover") && move(el, 1), 2800);
    return () => {
      off.abort();
      io.disconnect();
      clearInterval(t);
      clearTimeout(idle);
    };
  }, [n]);

  const press = (d: number) => {
    auto.current = false;
    move(rail.current, d);
  };

  return (
    <div className={s.railWrap}>
      <ul className={s.rail} ref={rail} aria-label="Edições da revista">
        {Array.from({ length: COPIES }, (_, k) =>
          covers.map((c) => (
            <li key={`${k}-${c.slug}`} aria-hidden={k !== MIDDLE || undefined}>
              <a href={`/revista/${c.slug}`} tabIndex={k === MIDDLE ? undefined : -1}>
                <span className={s.cover}>
                  <Image src={c.image} alt={`Capa da revista com ${c.name}`} width={384} height={543} sizes="230px" draggable={false} />
                </span>
                <b>{c.name}</b>
                {c.edition && <small>{c.edition}</small>}
              </a>
            </li>
          ))
        )}
      </ul>
      <div className={s.railNav}>
        <button type="button" onClick={() => press(-1)} aria-label="Edição anterior">
          <ArrowLeft size={20} />
        </button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- carga completa: ver ThirdPartyScripts */}
        <a href="/revista">Ver todas as edições</a>
        <button type="button" onClick={() => press(1)} aria-label="Próxima edição">
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
