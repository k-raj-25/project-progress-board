"use client";

import { useEffect, useRef } from "react";
import { frameLoop } from "@/lib/fx-pause";

type Beam = { x: number; y: number; w: number; len: number; angle: number; speed: number; hue: number; alpha: number; pulse: number };

const HUES = [22, 200, 265, 95]; // building orange, ready cyan, review violet, done lime

function makeBeam(width: number, height: number, initial = false): Beam {
  const angle = -35 + Math.random() * 10;
  return {
    x: Math.random() * width * 1.4 - width * 0.2,
    y: initial ? Math.random() * height * 1.6 : height + 200 + Math.random() * 300,
    w: 40 + Math.random() * 90,
    len: height * (1.2 + Math.random() * 0.8),
    angle,
    speed: 0.25 + Math.random() * 0.6,
    hue: HUES[Math.floor(Math.random() * HUES.length)] + (Math.random() * 16 - 8),
    alpha: 0.1 + Math.random() * 0.12,
    pulse: Math.random() * Math.PI * 2,
  };
}

/** Slow diagonal light beams drifting upward behind the board. */
export function BeamsBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let beams: Beam[] = [];

    const resize = () => {
      // The canvas is blurred 28px anyway, so a half-resolution buffer looks the same and costs a quarter.
      const dpr = 0.5;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      beams = Array.from({ length: 14 }, () => makeBeam(width, height, true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (const b of beams) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate((b.angle * Math.PI) / 180);
        const a = b.alpha * (0.75 + Math.sin(b.pulse) * 0.25);
        const g = ctx.createLinearGradient(0, 0, 0, b.len);
        g.addColorStop(0, `hsla(${b.hue}, 90%, 62%, 0)`);
        g.addColorStop(0.15, `hsla(${b.hue}, 90%, 62%, ${a * 0.6})`);
        g.addColorStop(0.5, `hsla(${b.hue}, 90%, 62%, ${a})`);
        g.addColorStop(0.85, `hsla(${b.hue}, 90%, 62%, ${a * 0.6})`);
        g.addColorStop(1, `hsla(${b.hue}, 90%, 62%, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(-b.w / 2, 0, b.w, b.len);
        ctx.restore();

        if (!reduce) {
          b.y -= b.speed;
          b.pulse += 0.012;
          if (b.y + b.len < -100) Object.assign(b, makeBeam(width, height));
        }
      }
    };

    resize();
    draw();
    const stop = reduce ? () => {} : frameLoop(draw, { fps: 30 });
    window.addEventListener("resize", resize);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <canvas ref={ref} className="absolute inset-0" style={{ filter: "blur(28px)" }} />
      <div className="absolute inset-0 bg-[radial-gradient(130%_90%_at_50%_0%,transparent_0%,var(--ink)_85%)]" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(70% 60% at 50% 30%, #000 20%, transparent 80%)",
        }}
      />
    </div>
  );
}
