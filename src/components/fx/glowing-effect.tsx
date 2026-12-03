"use client";

// Adapted from Aceternity's "Glowing Effect" on 21st.dev (manuarora700/glowing-effect):
// a border glow that follows the cursor around any container. Recoloured to the
// board's stage hues, with a `tint` prop so each lane and card glows in its own colour.
import { animate } from "motion/react";
import { memo, useCallback, useEffect, useRef } from "react";

type Props = {
  blur?: number;
  inactiveZone?: number;
  proximity?: number;
  spread?: number;
  borderWidth?: number;
  movementDuration?: number;
  /** A single colour to glow in; omit for the full stage rainbow. */
  tint?: string;
  disabled?: boolean;
};

const RAINBOW = `radial-gradient(circle, #ff8a3d 10%, #ff8a3d00 20%),
  radial-gradient(circle at 40% 40%, #38c8ff 5%, #38c8ff00 15%),
  radial-gradient(circle at 60% 60%, #9cf05a 10%, #9cf05a00 20%),
  radial-gradient(circle at 40% 60%, #b18cff 10%, #b18cff00 20%),
  repeating-conic-gradient(from 236.84deg at 50% 50%, #ff8a3d 0%, #38c8ff 5%, #9cf05a 10%, #b18cff 15%, #ff8a3d 20%)`;

export const GlowingEffect = memo(function GlowingEffect({
  blur = 0,
  inactiveZone = 0.6,
  proximity = 48,
  spread = 28,
  borderWidth = 1.5,
  movementDuration = 1.6,
  tint,
  disabled = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef({ x: 0, y: 0 });
  const raf = useRef(0);

  const handleMove = useCallback(
    (e?: { x: number; y: number }) => {
      if (!ref.current) return;
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const { left, top, width, height } = el.getBoundingClientRect();
        const x = e?.x ?? last.current.x;
        const y = e?.y ?? last.current.y;
        if (e) last.current = { x, y };
        const cx = left + width / 2;
        const cy = top + height / 2;
        if (Math.hypot(x - cx, y - cy) < 0.5 * Math.min(width, height) * inactiveZone) {
          el.style.setProperty("--active", "0");
          return;
        }
        const active = x > left - proximity && x < left + width + proximity && y > top - proximity && y < top + height + proximity;
        el.style.setProperty("--active", active ? "1" : "0");
        if (!active) return;
        const current = parseFloat(el.style.getPropertyValue("--start")) || 0;
        const target = (180 * Math.atan2(y - cy, x - cx)) / Math.PI + 90;
        const diff = ((target - current + 180) % 360) - 180;
        animate(current, current + diff, {
          duration: movementDuration,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (v) => el.style.setProperty("--start", String(v)),
        });
      });
    },
    [inactiveZone, proximity, movementDuration],
  );

  useEffect(() => {
    if (disabled) return;
    const onScroll = () => handleMove();
    const onMove = (e: PointerEvent) => handleMove(e);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    document.body.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener("scroll", onScroll, { capture: true });
      document.body.removeEventListener("pointermove", onMove);
    };
  }, [handleMove, disabled]);

  if (disabled) return null;

  const gradient = tint
    ? `radial-gradient(circle, ${tint} 10%, transparent 30%), repeating-conic-gradient(from 236.84deg at 50% 50%, ${tint} 0%, #ffffff 4%, ${tint} 10%, ${tint} 20%)`
    : RAINBOW;

  return (
    <div
      ref={ref}
      aria-hidden
      style={
        {
          "--blur": `${blur}px`,
          "--spread": spread,
          "--start": "0",
          "--active": "0",
          "--bw": `${borderWidth}px`,
          "--gradient": gradient,
          filter: blur ? `blur(${blur}px)` : undefined,
        } as React.CSSProperties
      }
      className="glow-fx pointer-events-none absolute inset-0 rounded-[inherit]"
    >
      <div className="glow-fx-ring rounded-[inherit]" />
    </div>
  );
});
