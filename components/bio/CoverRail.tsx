"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { BioCover } from "@/lib/bio";
import s from "@/app/bio/bio.module.css";

/** Capas em 3D: a do centro fica de frente e as outras viram conforme a rolagem. */
export default function CoverRail({ covers }: { covers: BioCover[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const auto = useRef(true);

  const move = (d: number) => {
    const el = rail.current;
    if (!el) return;
    const w = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    const end = el.scrollWidth - el.clientWidth - 4;
    const to = d > 0 && el.scrollLeft >= end ? 0 : d < 0 && el.scrollLeft < 4 ? end : el.scrollLeft + d * w;
    el.scrollTo({ left: to, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  useEffect(() => {
    const el = rail.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const off = new AbortController();
    const on = { signal: off.signal, passive: true } as const;
    let queued = false;
    const turn = () => {
      queued = false;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const li of el.children as HTMLCollectionOf<HTMLElement>) {
        const d = Math.max(-2, Math.min(2, (li.offsetLeft + li.offsetWidth / 2 - mid) / li.offsetWidth));
        li.style.setProperty("--d", d.toFixed(3));
        li.style.setProperty("--a", Math.abs(d).toFixed(3));
        li.style.zIndex = String(10 - Math.round(Math.abs(d) * 3));
      }
    };
    const queue = () => {
      if (!queued) requestAnimationFrame(turn);
      queued = true;
    };
    el.addEventListener("scroll", queue, on);
    addEventListener("resize", queue, on);
    const stop = () => void (auto.current = false);
    for (const e of ["pointerdown", "wheel", "keydown", "focusin"]) el.addEventListener(e, stop, on);
    turn();

    let seen = false;
    const io = new IntersectionObserver((e) => void (seen = e[0].isIntersecting), { threshold: 0.5 });
    io.observe(el);
    const t = setInterval(() => seen && auto.current && !document.hidden && !el.matches(":hover") && move(1), 2800);
    return () => {
      off.abort();
      io.disconnect();
      clearInterval(t);
    };
  }, []);

  const press = (d: number) => {
    auto.current = false;
    move(d);
  };

  return (
    <div className={s.railWrap}>
      <ul className={s.rail} ref={rail} aria-label="Edições da revista">
        {covers.map((c) => (
          <li key={c.slug}>
            <a href={`/revista/${c.slug}`}>
              <span className={s.cover}>
                <Image src={c.image} alt={`Capa da revista com ${c.name}`} width={384} height={543} sizes="230px" draggable={false} />
              </span>
              <b>{c.name}</b>
              {c.edition && <small>{c.edition}</small>}
            </a>
          </li>
        ))}
      </ul>
      <div className={s.railNav}>
        <button type="button" onClick={() => press(-1)} aria-label="Edição anterior">
          <ArrowLeft size={20} />
        </button>
        <Link href="/revista">Ver todas as edições</Link>
        <button type="button" onClick={() => press(1)} aria-label="Próxima edição">
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
