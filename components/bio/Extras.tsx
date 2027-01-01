"use client";

import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import type { BioNews } from "@/lib/bio";
import s from "@/app/bio/bio.module.css";

/** Manchetes do portal, uma por vez. Para de trocar com o mouse ou o foco em cima. */
export function Headlines({ news }: { news: BioNews[] }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || news.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => !document.hidden && setI((n) => (n + 1) % news.length), 4500);
    return () => clearInterval(t);
  }, [hold, news.length]);
  if (!news.length) return null;
  return (
    <a
      href={`/noticia/${news[i].slug}`}
      className={s.news}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <span className={s.live}>Agora no portal</span>
      <b key={i}>{news[i].title}</b>
    </a>
  );
}

/** Preenchimento dos botões: nasce onde o dedo ou o mouse toca. */
export function FillSpot() {
  useEffect(() => {
    const spot = (e: PointerEvent) => {
      const a = (e.target as Element).closest?.<HTMLElement>("[data-fill]");
      if (!a) return;
      const r = a.getBoundingClientRect();
      a.style.setProperty("--x", `${e.clientX - r.left}px`);
      a.style.setProperty("--y", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointerover", spot);
    document.addEventListener("pointerdown", spot);
    return () => {
      document.removeEventListener("pointerover", spot);
      document.removeEventListener("pointerdown", spot);
    };
  }, []);
  return null;
}

export function CopyEmail({ email }: { email: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={s.fill}
      data-fill
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          window.location.href = `mailto:${email}`;
        }
      }}
    >
      <Copy size={18} aria-hidden="true" />
      <span aria-live="polite">{done ? "E-mail copiado" : email}</span>
    </button>
  );
}
