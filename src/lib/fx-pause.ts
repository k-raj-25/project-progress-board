"use client";

/**
 * Background effects (beams, lane sparkles, grain, glows) pause while a drawer
 * or dialog is open, so the GPU isn't re-blurring a moving board behind it.
 */
let holds = 0;

export function holdFxPause(): () => void {
  holds += 1;
  document.documentElement.dataset.fx = "paused";
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds = Math.max(0, holds - 1);
    if (holds === 0) delete document.documentElement.dataset.fx;
  };
}

export const fxPaused = () => typeof document !== "undefined" && document.documentElement.dataset.fx === "paused";

/** requestAnimationFrame loop capped at `fps`, which idles while effects are paused or the tab is hidden. */
export function frameLoop(draw: () => void, { fps = 30, pausable = true } = {}): () => void {
  let raf = 0;
  let last = 0;
  let stopped = false;
  const step = 1000 / fps;
  const tick = (t: number) => {
    if (stopped) return;
    raf = requestAnimationFrame(tick);
    if (t - last < step) return;
    if (pausable && fxPaused()) return;
    last = t;
    draw();
  };
  raf = requestAnimationFrame(tick);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}
