"use client";

import { useEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import type { BioCover } from "@/lib/bio";
import s from "@/app/bio/bio.module.css";

const HOLD_M = 3200;
const HOLD_FACE = 4200;
const MORPH = 1500;

/**
 * Abertura da bio: a retícula de jornal forma o "m" e se transforma nos rostos das
 * últimas capas. Reage ao mouse e ao toque. Com "reduzir movimento", fica no "m".
 */
export default function Halftone({ covers, children }: { covers: BioCover[]; children: React.ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState<BioCover | null>(null);

  useEffect(() => {
    const el = hero.current;
    const cv = canvas.current;
    const cx = cv?.getContext("2d");
    if (!el || !cv || !cx) return;
    const off = new AbortController();
    const on = { signal: off.signal };
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const serif = getComputedStyle(el.querySelector("h1")!).fontFamily;

    let W = 0, H = 0, st = 10, nx = 0, ny = 0;
    let letter = new Float32Array(0), from = letter, to = letter, now = letter;
    let morphAt = -1e9, px = -999, py = -999, raf = 0, visible = true;
    let waves: { x: number; y: number; t: number }[] = [];
    const t0 = performance.now();
    const faces: { img: HTMLImageElement; cover: BioCover }[] = [];
    let step = 0;
    let timer = 0;

    const grid = () => {
      const o = document.createElement("canvas");
      o.width = nx;
      o.height = ny;
      return o.getContext("2d", { willReadFrequently: true })!;
    };

    function makeLetter() {
      const g = grid();
      const font = (n: number) => (g.font = `700 ${n}px ${serif}`);
      font(100);
      const size = Math.min((100 * nx * 0.88) / g.measureText("m").width, ny * 0.9);
      font(size);
      const h = g.measureText("m").actualBoundingBoxAscent;
      g.textAlign = "center";
      g.fillText("m", nx / 2, Math.max(h + 2, (ny - 170 / st) / 2 + h / 2));
      const p = g.getImageData(0, 0, nx, ny).data;
      return Float32Array.from({ length: nx * ny }, (_, i) => p[i * 4 + 3] / 255);
    }

    /** Recorta o rosto da capa e transforma o brilho em tamanho de ponto. */
    function makeFace(img: HTMLImageElement) {
      const g = grid();
      const ratio = nx / ny;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      let w = iw * 0.9;
      let h = w / ratio;
      if (h > ih * 0.74) {
        h = ih * 0.74;
        w = h * ratio;
      }
      g.drawImage(img, (iw - w) / 2, ih * 0.1, w, h, 0, 0, nx, ny);
      const p = g.getImageData(0, 0, nx, ny).data;
      const lum = Float32Array.from({ length: nx * ny }, (_, i) => (0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2]) / 255);
      const sorted = Float32Array.from(lum).sort();
      const lo = sorted[Math.floor(sorted.length * 0.12)];
      const hi = sorted[Math.floor(sorted.length * 0.97)];
      const clear = ny - 230 / st; // área do texto, mais calma
      const title = ny * 0.13; // nome da revista, que sairia cortado
      return lum.map((v, i) => {
        const y = Math.floor(i / nx);
        const k = Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))) ** 1.25;
        return k * Math.min(1, Math.max(0, y / title - 0.35) * 1.6) * (y > clear ? Math.max(0, 1 - (y - clear) / (60 / st)) : 1);
      });
    }

    function go(target: Float32Array<ArrayBuffer>, t = performance.now()) {
      from = now.slice();
      to = target;
      morphAt = t;
    }

    function next() {
      clearTimeout(timer);
      const face = step % 2 === 1 ? faces[((step - 1) / 2) % faces.length] : undefined;
      if (face && visible && !document.hidden) {
        go(makeFace(face.img));
        setShown(face.cover);
      } else if (step > 0 && !face) {
        go(letter);
        setShown(null);
      }
      timer = window.setTimeout(
        () => {
          if (faces.length && visible && !document.hidden) step++;
          next();
        },
        face ? HOLD_FACE : HOLD_M
      );
    }

    function build() {
      W = el!.clientWidth;
      H = el!.clientHeight;
      const d = Math.min(devicePixelRatio || 1, 2);
      cv!.width = W * d;
      cv!.height = H * d;
      cx!.setTransform(d, 0, 0, d, 0, 0);
      st = Math.max(6.5, W / 66);
      nx = Math.ceil(W / st) + 1;
      ny = Math.ceil(H / st) + 1;
      letter = makeLetter();
      const face = step % 2 === 1 ? faces[((step - 1) / 2) % faces.length] : undefined;
      to = face ? makeFace(face.img) : letter;
      from = to;
      now = to.slice();
    }

    function draw(t: number) {
      cx!.clearRect(0, 0, W, H);
      const big = new Path2D();
      const small = new Path2D();
      const sec = (t - t0) / 1000;
      const intro = calm ? 9 : sec * 1.1;
      const m = calm ? 1 : (t - morphAt) / MORPH;
      waves = waves.filter((w) => t - w.t < 1800);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const c = j * nx + i;
          // a troca nasce no centro e se espalha
          const delay = Math.hypot(i / nx - 0.5, j / ny - 0.4) * 0.75;
          const q = Math.max(0, Math.min(1, (m - delay) / 0.45));
          const e = q * q * (3 - 2 * q);
          const v = (now[c] = from[c] + (to[c] - from[c]) * e);
          const swirl = Math.sin(q * Math.PI) * st * 1.6;
          let x = i * st + swirl * Math.cos(c);
          let y = j * st + swirl * Math.sin(c * 1.7);
          const k = Math.max(0, Math.min(1, intro * 1.6 - (i / nx + j / ny)));
          let r = v > 0.08 ? st * (0.13 + 0.41 * v) * k : st * 0.11;
          r *= 1 + 0.1 * Math.sin(sec * 1.7 - i * 0.14 + j * 0.1);
          const dx = x - px;
          const dy = y - py;
          const d = Math.hypot(dx, dy);
          if (d < 110) {
            const f = (1 - d / 110) ** 2;
            x += (dx / (d || 1)) * f * 20;
            y += (dy / (d || 1)) * f * 20;
            r *= 1 + f * 0.6;
          }
          for (const w of waves) {
            const a = (t - w.t) / 1800;
            const z = Math.abs(Math.hypot(x - w.x, y - w.y) - a * W * 1.1);
            if (z < 46) r += (1 - z / 46) * (1 - a) * st * 0.42;
          }
          const path = v > 0.08 ? big : small;
          path.moveTo(x + r, y);
          path.arc(x, y, Math.max(r, 0.1), 0, 7);
        }
      cx!.fillStyle = "#a50a16";
      cx!.fill(small);
      cx!.fillStyle = "#fff";
      cx!.fill(big);
    }

    const loop = (t: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      draw(t);
      if (!calm) raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(() => {
      build();
      wake();
    });
    ro.observe(el);
    const io = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      wake();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", wake, on);
    document.fonts.load(`700 100px ${serif}`, "m").then(() => {
      if (off.signal.aborted) return;
      build();
      wake();
    }, () => {});

    if (!calm) {
      // pelo otimizador do próprio site: leve e sem bloqueio para ler os pixels
      for (const cover of covers.slice(0, 6)) {
        const img = new Image();
        img.onload = () => faces.push({ img, cover });
        img.src = getImageProps({ src: cover.image, alt: "", width: 256, height: 362 }).props.src;
      }
      next();
    }

    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
    };
    const away = () => void (px = py = -999);
    el.addEventListener("pointermove", at, on);
    el.addEventListener("pointerleave", away, on);
    el.addEventListener("pointercancel", away, on);
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (calm) return;
        at(e);
        waves.push({ x: px, y: py, t: performance.now() });
        if (faces.length && performance.now() - morphAt > MORPH) {
          step++;
          next();
        }
      },
      on
    );

    return () => {
      off.abort();
      ro.disconnect();
      io.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [covers]);

  return (
    <header className={s.hero} ref={hero}>
      <canvas ref={canvas} aria-hidden="true" />
      <p className={s.who} data-on={shown ? "" : undefined} aria-hidden="true">
        {shown && (
          <>
            Na capa: <b>{shown.name}</b>
          </>
        )}
      </p>
      <div>{children}</div>
    </header>
  );
}
