"use client";

import { useEffect, useRef } from "react";

/**
 * Gooey liquid trail behind the pointer. Blobs are drawn on a canvas and run
 * through an SVG goo filter so neighbours melt together. The colour follows
 * the stage of whatever lane the pointer is over (data-lane-color).
 * Off on touch devices and with reduced motion.
 */
export function LiquidCursor({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!enabled || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    type Blob = { x: number; y: number; r: number; vx: number; vy: number; life: number; color: string };
    let blobs: Blob[] = [];
    let raf = 0;
    let color = "#38c8ff";
    let lastX = -1;
    let lastY = -1;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    const onMove = (e: PointerEvent) => {
      const lane = (e.target as HTMLElement | null)?.closest?.("[data-lane-color]") as HTMLElement | null;
      color = lane?.dataset.laneColor ?? "#38c8ff";
      const dist = lastX < 0 ? 0 : Math.hypot(e.clientX - lastX, e.clientY - lastY);
      const n = Math.min(4, 1 + Math.floor(dist / 14));
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 1 : i / (n - 1);
        blobs.push({
          x: lastX < 0 ? e.clientX : lastX + (e.clientX - lastX) * t,
          y: lastY < 0 ? e.clientY : lastY + (e.clientY - lastY) * t,
          r: 7 + Math.random() * 7,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6 - 0.25,
          life: 1,
          color,
        });
      }
      lastX = e.clientX;
      lastY = e.clientY;
      if (blobs.length > 160) blobs = blobs.slice(-160);
    };
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const b of blobs) {
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 0.03;
        ctx.globalAlpha = Math.max(0, b.life) * 0.4;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * Math.max(0.2, b.life), 0, Math.PI * 2);
        ctx.fill();
      }
      blobs = blobs.filter((b) => b.life > 0);
      raf = requestAnimationFrame(tick);
    };

    resize();
    tick();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <svg aria-hidden className="pointer-events-none fixed h-0 w-0">
        <filter id="goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </svg>
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[55] mix-blend-screen" style={{ filter: "url(#goo)" }} />
    </>
  );
}
