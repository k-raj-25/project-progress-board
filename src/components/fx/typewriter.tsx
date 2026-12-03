"use client";

import { useEffect, useState } from "react";

/** Types its text out once, with a blinking caret while typing. */
export function Typewriter({ text, speed = 14, className = "" }: { text: string; speed?: number; className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(text.length);
    const id = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(id), v) : v + 1)), speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      {n < text.length && <span aria-hidden className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-s-building" />}
    </span>
  );
}
