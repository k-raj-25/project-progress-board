"use client";

import { useEffect, useRef } from "react";
import { frameLoop } from "@/lib/fx-pause";

/** Floating twinkling particles that fill their parent. */
export function Sparkles({
  color = "#ffd27a",
  density = 40,
  speed = 0.35,
  className = "",
  pausable = true,
}: {
  color?: string;
  density?: number;
  speed?: number;
  className?: string;
  /** false keeps it running while background effects are paused (e.g. inside the open drawer). */
  pausable?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    type P = { x: number; y: number; r: number; vy: number; vx: number; tw: number; ph: number };
    let ps: P[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent.clientWidth;
      h = parent.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / 10000 * (density / 10));
      ps = Array.from({ length: Math.max(6, n) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.4 + Math.random() * 1.4,
        vy: -(0.1 + Math.random()) * speed,
        vx: (Math.random() - 0.5) * speed * 0.4,
        tw: 0.02 + Math.random() * 0.05,
        ph: Math.random() * Math.PI * 2,
      }));
    };
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (const p of ps) {
        p.ph += p.tw;
        if (!reduce) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -4) {
            p.y = h + 4;
            p.x = Math.random() * w;
          }
          if (p.x < -4) p.x = w + 4;
          if (p.x > w + 4) p.x = -4;
        }
        // A faint halo instead of shadowBlur, which is very costly per frame.
        const a = 0.35 + 0.65 * Math.abs(Math.sin(p.ph));
        ctx.globalAlpha = a * 0.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    resize();
    tick();
    const stop = reduce ? () => {} : frameLoop(tick, { fps: 30, pausable });
    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    return () => {
      stop();
      ro.disconnect();
    };
  }, [color, density, speed, pausable]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 ${className}`} />;
}
