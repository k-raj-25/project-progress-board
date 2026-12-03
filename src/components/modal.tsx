"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { holdFxPause } from "@/lib/fx-pause";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Freeze the board's background effects while the dialog is open.
  useEffect(() => (open ? holdFxPause() : undefined), [open]);

  return (
    <AnimatePresence>
      {open && (
        <div data-fx-live className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.92, y: 20, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.96, y: 10, filter: "blur(6px)" }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={`relative max-h-[88vh] w-full overflow-y-auto rounded-2xl border border-line-strong bg-ink-2 p-6 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] ${wide ? "max-w-2xl" : "max-w-md"}`}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-panel-strong hover:text-text" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] leading-relaxed text-faint">{hint}</span>}
    </label>
  );
}

export const inputCls = "w-full rounded-xl border border-line bg-panel px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-s-ready";
export const primaryBtn = "sheen inline-flex items-center justify-center gap-2 rounded-xl bg-text px-4 py-2.5 text-sm font-semibold text-ink transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50";
