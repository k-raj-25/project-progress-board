"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useState } from "react";

type Burst = { id: number; x: number; y: number };
const COLORS = ["#9cf05a", "#38c8ff", "#ff8a3d", "#b18cff", "#ffd27a", "#ffffff"];

const Ctx = createContext<(x: number, y: number) => void>(() => {});
export const useConfetti = () => useContext(Ctx);

function Pieces({ x, y }: { x: number; y: number }) {
  const pieces = Array.from({ length: 34 }, (_, i) => {
    const angle = (i / 34) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 70 + Math.random() * 120;
    return {
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist - 40,
      rot: Math.random() * 720 - 360,
      color: COLORS[i % COLORS.length],
      w: 4 + Math.random() * 5,
      h: 6 + Math.random() * 8,
      round: Math.random() > 0.6,
    };
  });
  return (
    <div className="pointer-events-none fixed z-[70]" style={{ left: x, top: y }}>
      {[0, 0.12].map((d) => (
        <motion.span
          key={d}
          className="absolute block rounded-full border-2 border-s-done"
          style={{ left: -60, top: -60, width: 120, height: 120, boxShadow: "0 0 30px #9cf05a" }}
          initial={{ scale: 0.1, opacity: 0.9 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.9, delay: d, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: p.w, height: p.round ? p.w : p.h, background: p.color, borderRadius: p.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: p.dx, y: [0, p.dy, p.dy + 90], opacity: [1, 1, 0], rotate: p.rot, scale: 1 }}
          transition={{ duration: 1.3, ease: [0.2, 0.7, 0.3, 1], times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  );
}

export function ConfettiProvider({ children }: { children: React.ReactNode }) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const fire = useCallback((x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((b) => [...b, { id, x, y }]);
    setTimeout(() => setBursts((b) => b.filter((p) => p.id !== id)), 1500);
  }, []);
  return (
    <Ctx.Provider value={fire}>
      {children}
      <AnimatePresence>
        {bursts.map((b) => (
          <Pieces key={b.id} x={b.x} y={b.y} />
        ))}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
