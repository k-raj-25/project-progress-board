"use client";

import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

export function CopyBox({ value, mono = true, multiline }: { value: string; mono?: boolean; multiline?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="group relative">
      <pre className={`max-h-40 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-ink px-3 py-2.5 pr-10 text-[11.5px] leading-relaxed text-muted ${mono ? "font-mono" : ""} ${multiline ? "break-words" : "truncate"}`}>{value}</pre>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        }}
        className="absolute right-2 top-2 rounded-lg p-1.5 text-muted hover:bg-panel-strong hover:text-text"
        aria-label="Copy"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(done)} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} className="block">
            {done ? <Check className="size-3.5 text-s-done" /> : <Copy className="size-3.5" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
