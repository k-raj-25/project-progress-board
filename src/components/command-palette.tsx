"use client";

import { CornerDownLeft, FolderKanban, Search, SquareKanban } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { STAGE_LABEL } from "@/lib/stages";
import type { CardDTO, ProjectSummary } from "@/lib/types";

type Item = { id: string; kind: "project" | "card"; label: string; sub: string; run: () => void };

export function CommandPalette({
  open,
  setOpen,
  projects,
  cards,
  onProject,
  onCard,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  projects: ProjectSummary[];
  cards: CardDTO[];
  onProject: (slug: string) => void;
  onCard: (c: CardDTO) => void;
}) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const t = q.toLowerCase();
    const ps: Item[] = projects
      .filter((p) => p.name.toLowerCase().includes(t) || (p.repoFullName ?? "").toLowerCase().includes(t))
      .map((p) => ({ id: p.id, kind: "project", label: p.name, sub: p.repoFullName ?? `${p.cards} cards`, run: () => onProject(p.slug) }));
    const cs: Item[] = cards
      .filter((c) => c.title.toLowerCase().includes(t) || c.key.toLowerCase().includes(t))
      .map((c) => ({ id: c.id, kind: "card", label: c.title, sub: `${c.key} · ${STAGE_LABEL[c.stage]}`, run: () => onCard(c) }));
    return [...ps, ...cs].slice(0, 30);
  }, [q, projects, cards, onProject, onCard]);

  const choose = (i: Item) => {
    setOpen(false);
    i.run();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line-strong bg-ink-2/95 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-faint" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => Math.min(s + 1, items.length - 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => Math.max(s - 1, 0));
                  }
                  if (e.key === "Enter" && items[sel]) choose(items[sel]);
                  if (e.key === "Escape") setOpen(false);
                }}
                placeholder="Jump to a project or card…"
                className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
              />
              <kbd className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint">esc</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-faint">Nothing matches “{q}”</li>}
              {items.map((it, i) => {
                const Icon = it.kind === "project" ? FolderKanban : SquareKanban;
                return (
                  <li key={`${it.kind}-${it.id}`}>
                    <button onMouseEnter={() => setSel(i)} onClick={() => choose(it)} className="relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left">
                      {sel === i && <motion.span layoutId="palette-sel" className="absolute inset-0 rounded-xl bg-panel-strong" transition={{ type: "spring", stiffness: 600, damping: 40 }} />}
                      <Icon className={`relative size-4 ${it.kind === "project" ? "text-s-ready" : "text-muted"}`} />
                      <span className="relative min-w-0 flex-1">
                        <span className="block truncate text-sm">{it.label}</span>
                        <span className="block truncate font-mono text-[10.5px] text-faint">{it.sub}</span>
                      </span>
                      {sel === i && <CornerDownLeft className="relative size-3.5 text-faint" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
