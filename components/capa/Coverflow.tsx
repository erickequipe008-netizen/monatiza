"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "@/app/capa/capa.module.css";

export type Cover = { file: string; name: string; light: string };

/** Carrossel 3D das capas. A luz do fundo acompanha a capa da frente. */
export default function Coverflow({ covers }: { covers: Cover[] }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const n = covers.length;
  const go = (i: number) => {
    setAuto(false);
    setAt((i + n) % n);
  };

  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden && !stage.current?.matches(":hover")) setAt((a) => (a + 1) % n);
    }, 3000);
    return () => clearInterval(t);
  }, [auto, n]);

  // o palco inclina de leve seguindo o mouse
  function tilt(e: React.PointerEvent) {
    const el = stage.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -9}deg`);
    el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
  }

  return (
    <div className={s.flow} role="group" aria-roledescription="carrossel" aria-label="Capas já publicadas" style={{ "--light": covers[at].light } as React.CSSProperties}>
      <div className={s.aura} aria-hidden="true" />
      <div
        ref={stage}
        className={s.stage}
        onPointerMove={tilt}
        onPointerLeave={() => {
          stage.current?.style.setProperty("--rx", "0deg");
          stage.current?.style.setProperty("--ry", "0deg");
        }}
        onPointerDown={(e) => (drag.current = e.clientX)}
        onPointerUp={(e) => {
          const d = drag.current === null ? 0 : e.clientX - drag.current;
          drag.current = null;
          if (Math.abs(d) > 36) go(at + (d < 0 ? 1 : -1));
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className={s.deck}>
          {covers.map((c, i) => {
            let off = (i - at + n) % n;
            if (off > n / 2) off -= n;
            const d = Math.abs(off);
            return (
              <div
                key={c.file}
                className={s.card3d}
                aria-hidden={off !== 0}
                onClick={() => off && Math.abs(off) < 3 && go(i)}
                style={{
                  transform: `translateX(${off * 46}%) translateZ(${d * -150}px) rotateY(${off * -24}deg)`,
                  opacity: d > 2 ? 0 : 1,
                  zIndex: 10 - d,
                  filter: `brightness(${1 - d * 0.28})`,
                }}
              >
                <Image
                  src={`/capa/${c.file}.webp`}
                  alt={`Capa da Revista Empreende com ${c.name}`}
                  width={900}
                  height={1273}
                  sizes="(max-width: 960px) 62vw, 340px"
                  loading="eager"
                  fetchPriority={i === 0 ? "high" : "auto"}
                  draggable={false}
                />
                {off === 0 && <span key={at} className={s.gloss} />}
              </div>
            );
          })}
        </div>
      </div>
      <div className={s.flowNav}>
        <button type="button" onClick={() => go(at - 1)} aria-label="Capa anterior">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span key={at} className={s.flowName}>
          {covers[at].name}
        </span>
        <button type="button" onClick={() => go(at + 1)} aria-label="Próxima capa">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  );
}
