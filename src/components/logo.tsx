"use client";

import { motion } from "motion/react";

// The "Shipped Tick" mark: one pill per stage, in stage order, placed so the
// pills trace a check mark. Geometry matches docs/brand/pb-symbol.svg (256 grid).
const FULL = [
  { x: 23, y: 104, c: "var(--s-backlog)" },
  { x: 67, y: 148, c: "var(--s-ready)" },
  { x: 111, y: 108, c: "var(--s-building)" },
  { x: 155, y: 68, c: "var(--s-review)" },
  { x: 199, y: 28, c: "var(--s-done)" },
];
const FULL_PILL = { w: 34, h: 76 };

// Small-size cut (24px and below): three fat pills, Ready / Building / Done.
const SMALL = [
  { x: 24, y: 72, c: "var(--s-ready)" },
  { x: 100, y: 120, c: "var(--s-building)" },
  { x: 176, y: 36, c: "var(--s-done)" },
];
const SMALL_PILL = { w: 56, h: 100 };

type Props = {
  size?: number;
  /** Force the 3-pill small cut. Defaults to true at 24px and below. */
  small?: boolean;
  /** Pills drop in on mount, then breathe gently. */
  animated?: boolean;
  /** Soft stage-coloured glow, for hero placements on dark. */
  glow?: boolean;
  className?: string;
};

export function LogoMark({ size = 32, small, animated = false, glow = false, className }: Props) {
  const useSmall = small ?? size <= 24;
  const pills = useSmall ? SMALL : FULL;
  const { w, h } = useSmall ? SMALL_PILL : FULL_PILL;

  return (
    <svg viewBox="0 0 256 256" width={size} height={size} className={className} role="img" aria-label="Progress Board" style={{ overflow: "visible" }}>
      {pills.map((p, i) => (
        <motion.g
          key={p.c}
          animate={animated ? { y: [0, -10, 0] } : undefined}
          transition={animated ? { duration: 2.4, delay: 1.2 + i * 0.12, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" } : undefined}
        >
          <motion.rect
            x={p.x}
            width={w}
            height={h}
            rx={w / 2}
            fill={p.c}
            style={glow ? { filter: `drop-shadow(0 0 ${w * 0.5}px ${p.c})` } : undefined}
            initial={animated ? { y: p.y - 90, opacity: 0 } : { y: p.y }}
            animate={{ y: p.y, opacity: 1 }}
            transition={animated ? { type: "spring", stiffness: 320, damping: 14, delay: 0.15 + i * 0.08 } : { duration: 0 }}
          />
        </motion.g>
      ))}
    </svg>
  );
}

/** The mark on its dark rounded tile, as used for the app icon. */
export function LogoTile({ size = 32, animated = false, className = "" }: { size?: number; animated?: boolean; className?: string }) {
  const inner = Math.round(size * 0.72);
  return (
    <span
      className={`grid shrink-0 place-items-center border border-line bg-ink-2 ${className}`}
      style={{ width: size, height: size, borderRadius: size * 0.22 }}
    >
      <LogoMark size={inner} animated={animated} />
    </span>
  );
}
