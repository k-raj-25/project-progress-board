"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GitPullRequest, Sparkles, SquareArrowOutUpRight, Check } from "lucide-react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import type { CardDTO } from "@/lib/types";
import { GlowingEffect } from "./fx/glowing-effect";
import { ScrambleText } from "./fx/scramble-text";

const STAGE_VAR: Record<CardDTO["stage"], string> = {
  BACKLOG: "var(--s-backlog)",
  READY: "var(--s-ready)",
  BUILDING: "var(--s-building)",
  IN_REVIEW: "var(--s-review)",
  DONE: "var(--s-done)",
};

const STAGE_HEX: Record<CardDTO["stage"], string> = {
  BACKLOG: "#8b93b8",
  READY: "#38c8ff",
  BUILDING: "#ff8a3d",
  IN_REVIEW: "#b18cff",
  DONE: "#9cf05a",
};

export function CardFace({ card, flash, lifted }: { card: CardDTO; flash?: boolean; lifted?: boolean }) {
  // Pointer-following tilt and spotlight
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const rx = useSpring(0, { stiffness: 220, damping: 18 });
  const ry = useSpring(0, { stiffness: 220, damping: 18 });
  const spot = useMotionTemplate`radial-gradient(220px circle at ${mx}% ${my}%, color-mix(in oklab, ${STAGE_VAR[card.stage]} 16%, transparent), transparent 70%)`;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    mx.set(px * 100);
    my.set(py * 100);
    rx.set((0.5 - py) * 7);
    ry.set((px - 0.5) * 9);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  const building = card.stage === "BUILDING";
  const done = card.stage === "DONE";

  return (
    <motion.div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: lifted ? 0 : rx, rotateY: lifted ? 0 : ry, transformPerspective: 800 }}
      animate={flash ? { scale: [1, 1.04, 1], boxShadow: ["0 0 0 0 rgba(0,0,0,0)", `0 0 0 3px ${STAGE_VAR[card.stage]}`, "0 0 0 0 rgba(0,0,0,0)"] } : undefined}
      transition={{ duration: 1.1 }}
      className={`group relative rounded-xl border bg-ink-2/80 p-3 backdrop-blur-xl transition-colors ${
        building ? "building-border border-transparent" : "border-line hover:border-line-strong"
      } ${lifted ? "shadow-[0_30px_60px_-12px_rgba(0,0,0,0.8)]" : ""}`}
    >
      {!lifted && <GlowingEffect tint={STAGE_HEX[card.stage]} spread={32} proximity={40} borderWidth={1.5} />}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity group-hover:opacity-100" style={{ background: spot }} />
      {building && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
          <div className="scanline absolute inset-x-0 h-10" />
        </div>
      )}
      <span aria-hidden className="absolute left-0 top-3 h-5 w-[3px] rounded-r-full" style={{ background: STAGE_VAR[card.stage], boxShadow: `0 0 12px ${STAGE_VAR[card.stage]}` }} />

      <div className="relative flex items-center justify-between gap-2">
        <ScrambleText text={card.key} replayOnHover className="font-mono text-[10.5px] tracking-tight text-faint" />
        {done && (
          <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 14 }} className="grid size-4 place-items-center rounded-full bg-s-done text-ink">
            <Check className="size-3" strokeWidth={3} />
          </motion.span>
        )}
      </div>
      <p className={`relative mt-1 text-[13.5px] font-medium leading-snug ${done ? "text-muted line-through decoration-faint" : ""}`}>{card.title}</p>
      {card.description && <p className="relative mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{card.description}</p>}

      {(building || card.sessionUrl || card.prUrl) && (
        <div className="relative mt-2.5 flex items-center gap-2 text-[11px]">
          {building && (
            <span className="inline-flex items-center gap-1 bg-[linear-gradient(90deg,var(--s-building),#ffd27a,var(--s-building))] bg-[length:200%_100%] bg-clip-text font-medium text-transparent [animation:sheen-text_2s_linear_infinite]">
              <Sparkles className="size-3 text-s-building" /> Claude is building
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5">
            {card.sessionUrl && (
              <a href={card.sessionUrl} target="_blank" rel="noreferrer" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className="rounded-md p-1 text-muted hover:bg-panel-strong hover:text-text" title="Open Claude session">
                <SquareArrowOutUpRight className="size-3.5" />
              </a>
            )}
            {card.prUrl && (
              <a href={card.prUrl} target="_blank" rel="noreferrer" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className="rounded-md p-1 text-muted hover:bg-panel-strong hover:text-s-review" title="Open pull request">
                <GitPullRequest className="size-3.5" />
              </a>
            )}
          </span>
        </div>
      )}
    </motion.div>
  );
}

export function SortableCard({ card, onOpen, flash }: { card: CardDTO; onOpen: () => void; flash?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id, data: { stage: card.stage } });
  // dnd-kit owns the outer transform; motion animates the inner element only.
  return (
    <div
      ref={setNodeRef}
      data-card={card.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e);
        if (e.key === "Enter" && !e.defaultPrevented) onOpen();
      }}
      className="cursor-grab touch-none outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-s-ready active:cursor-grabbing"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
        animate={{ opacity: isDragging ? 0.25 : 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <CardFace card={card} flash={flash} />
      </motion.div>
    </div>
  );
}
