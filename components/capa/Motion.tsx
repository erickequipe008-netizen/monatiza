"use client";

import { useEffect } from "react";
import s from "@/app/capa/capa.module.css";

/**
 * Movimento da página: entrada dos blocos, números que contam, luz que segue o
 * mouse nos cartões e linha das etapas ligada à rolagem. Sem JavaScript, ou com
 * "reduzir movimento" ligado, tudo aparece pronto.
 */
export default function Motion() {
  useEffect(() => {
    const root = document.getElementById("capa");
    if (!root) return;
    const off = new AbortController();
    const opt = { signal: off.signal, passive: true } as const;

    const bar = root.querySelector<HTMLElement>("[data-bar]");
    const offer = root.querySelector("#participar");
    const hero = root.querySelector("[data-hero]");
    const line = root.querySelector<HTMLElement>("[data-line]");
    const steps = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let queued = false;
    const onScroll = () => {
      queued = false;
      const mid = innerHeight * 0.62;
      if (line) {
        const r = line.getBoundingClientRect();
        line.style.setProperty("--p", String(still ? 1 : Math.min(1, Math.max(0, (mid - r.top) / r.height))));
      }
      steps.forEach((el) => el.toggleAttribute("data-on", still || el.getBoundingClientRect().top < mid));
      if (bar && hero && offer) {
        const o = offer.getBoundingClientRect();
        const show = hero.getBoundingClientRect().bottom < innerHeight * 0.4 && !(o.top < innerHeight && o.bottom > 0);
        bar.toggleAttribute("data-show", show);
        bar.inert = !show;
      }
    };
    const queue = () => {
      if (!queued) requestAnimationFrame(onScroll);
      queued = true;
    };
    addEventListener("scroll", queue, opt);
    addEventListener("resize", queue, opt);
    onScroll();
    if (still) return () => off.abort();

    root.classList.add(s.anim);
    const io = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          e.target.setAttribute("data-in", "");
          e.target.querySelectorAll<HTMLElement>("[data-count]").forEach(count);
        }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    root.querySelectorAll("[data-rev]").forEach((el) => io.observe(el));

    root.addEventListener(
      "pointermove",
      (e) => {
        const card = (e.target as Element).closest<HTMLElement>("[data-spot]");
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      },
      opt
    );

    return () => {
      off.abort();
      io.disconnect();
      root.classList.remove(s.anim);
    };
  }, []);
  return null;
}

function count(el: HTMLElement) {
  const to = Number(el.dataset.count);
  const from = to > 1000 ? to - 60 : 0;
  const t0 = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / 1500);
    el.textContent = String(Math.round(from + (to - from) * (1 - (1 - p) ** 4)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
