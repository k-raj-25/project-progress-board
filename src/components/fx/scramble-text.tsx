"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "!<>-_\\/[]{}—=+*^?#░▒▓█01ABCDEFXYZ";

/**
 * Decrypt-style reveal: characters cycle through glyphs and settle left to
 * right. Re-runs whenever `text` changes, and on hover when `replayOnHover`.
 */
export function ScrambleText({
  text,
  className,
  speed = 28,
  stagger = 2.2,
  replayOnHover = false,
  as: Tag = "span",
}: {
  text: string;
  className?: string;
  speed?: number;
  stagger?: number;
  replayOnHover?: boolean;
  as?: "span" | "h1" | "p";
}) {
  const [out, setOut] = useState(text);
  const [run, setRun] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOut(text);
      return;
    }
    let frame = 0;
    const chars = [...text];
    timer.current = setInterval(() => {
      frame++;
      const settled = Math.floor(frame / stagger);
      setOut(
        chars
          .map((c, i) => (c === " " || i < settled ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(""),
      );
      if (settled >= chars.length && timer.current) clearInterval(timer.current);
    }, speed);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [text, speed, stagger, run]);

  return (
    <Tag className={className} aria-label={text} onMouseEnter={replayOnHover ? () => setRun((r) => r + 1) : undefined}>
      <span aria-hidden>{out}</span>
    </Tag>
  );
}
