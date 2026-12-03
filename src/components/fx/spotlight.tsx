"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useEffect } from "react";

/** A soft light that trails the pointer and reveals a dot grid underneath it. */
export function Spotlight() {
  const mx = useMotionValue(-1000);
  const my = useMotionValue(-1000);
  const x = useSpring(mx, { stiffness: 120, damping: 24 });
  const y = useSpring(my, { stiffness: 120, damping: 24 });
  const light = useMotionTemplate`radial-gradient(520px circle at ${x}px ${y}px, rgb(120 160 255 / 0.10), transparent 60%)`;
  const reveal = useMotionTemplate`radial-gradient(260px circle at ${x}px ${y}px, #000 0%, transparent 100%)`;

  useEffect(() => {
    const on = (e: PointerEvent) => {
      mx.set(e.clientX);
      my.set(e.clientY);
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [mx, my]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-[5]">
      <motion.div className="absolute inset-0" style={{ background: light }} />
      <motion.div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgb(255 255 255 / 0.35) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          WebkitMaskImage: reveal,
          maskImage: reveal,
        }}
      />
    </div>
  );
}
