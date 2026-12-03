"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STAGES, STAGE_LABEL, type StageName } from "@/lib/stages";
import type { CardDTO } from "@/lib/types";
import { CardFace, SortableCard } from "./card-tile";
import { useConfetti } from "./confetti";
import { GlowingEffect } from "./fx/glowing-effect";
import { Sparkles } from "./fx/sparkles";

type Columns = Record<StageName, CardDTO[]>;

const STAGE_VAR: Record<StageName, string> = {
  BACKLOG: "var(--s-backlog)",
  READY: "var(--s-ready)",
  BUILDING: "var(--s-building)",
  IN_REVIEW: "var(--s-review)",
  DONE: "var(--s-done)",
};

const STAGE_HEX: Record<StageName, string> = {
  BACKLOG: "#8b93b8",
  READY: "#38c8ff",
  BUILDING: "#ff8a3d",
  IN_REVIEW: "#b18cff",
  DONE: "#9cf05a",
};

const STAGE_HINT: Record<StageName, string> = {
  BACKLOG: "Ideas and rough features",
  READY: "Specced and ready for Claude",
  BUILDING: "Claude is on it",
  IN_REVIEW: "Pull request open",
  DONE: "Merged and shipped",
};

function group(cards: CardDTO[]): Columns {
  const cols = Object.fromEntries(STAGES.map((s) => [s, [] as CardDTO[]])) as Columns;
  for (const c of [...cards].sort((a, b) => a.position - b.position)) cols[c.stage].push(c);
  return cols;
}

function findStage(cols: Columns, id: string): StageName | null {
  if ((STAGES as readonly string[]).includes(id)) return id as StageName;
  return STAGES.find((s) => cols[s].some((c) => c.id === id)) ?? null;
}

function positionAt(list: CardDTO[], index: number): number {
  const prev = list[index - 1]?.position;
  const next = list[index + 1]?.position;
  if (prev !== undefined && next !== undefined) return (prev + next) / 2;
  if (prev !== undefined) return prev + 1024;
  if (next !== undefined) return next - 1024;
  return 1024;
}

function Count({ n }: { n: number }) {
  return (
    <span className="relative inline-flex h-5 min-w-5 items-center justify-center overflow-hidden rounded-full bg-panel-strong px-1.5 font-mono text-[11px] tabular-nums text-muted">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={n} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
          {n}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Lane({
  stage,
  cards,
  index,
  flashIds,
  onOpen,
  onAdd,
}: {
  stage: StageName;
  cards: CardDTO[];
  index: number;
  flashIds: Set<string>;
  onOpen: (c: CardDTO) => void;
  onAdd?: (title: string) => Promise<void>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const color = STAGE_VAR[stage];

  const submit = async () => {
    const t = title.trim();
    if (!t || !onAdd) return;
    setTitle("");
    await onAdd(t);
  };

  return (
    <motion.section
      data-lane={stage}
      data-lane-color={STAGE_HEX[stage]}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 * index, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="flex w-[300px] shrink-0 flex-col md:w-auto md:min-w-0 md:flex-1"
    >
      <header className="mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            {stage === "BUILDING" && cards.length > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full opacity-70" style={{ background: color }} />}
            <span className="relative inline-flex size-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
          </span>
          <h2 className="text-sm font-semibold tracking-tight">{STAGE_LABEL[stage]}</h2>
          <Count n={cards.length} />
        </div>
        <p className="mt-0.5 pl-[18px] text-[11px] text-faint">{STAGE_HINT[stage]}</p>
        <div className={`mt-2 h-[3px] rounded-full ${stage === "BUILDING" && cards.length > 0 ? "stripes" : ""}`} style={stage === "BUILDING" && cards.length > 0 ? undefined : { background: `linear-gradient(90deg, ${color}, transparent)`, opacity: 0.5 }} />
      </header>

      <div
        ref={setNodeRef}
        className="relative flex min-h-[200px] flex-1 flex-col gap-2.5 rounded-2xl border p-2 transition-all duration-300"
        style={{
          borderColor: isOver ? color : "var(--line)",
          background: isOver ? `color-mix(in oklab, ${color} 7%, transparent)` : "var(--panel)",
          boxShadow: isOver ? `0 0 0 1px ${color}, 0 0 40px -10px ${color}` : undefined,
        }}
      >
        <GlowingEffect tint={STAGE_HEX[stage]} spread={18} proximity={0} inactiveZone={0.2} borderWidth={1} movementDuration={2.4} />
        {stage === "BUILDING" && cards.length > 0 && <Sparkles color="#ffb36b" density={14} speed={0.25} className="rounded-2xl opacity-70" />}
        {stage === "DONE" && cards.length > 0 && <Sparkles color="#9cf05a" density={5} speed={0.15} className="rounded-2xl opacity-50" />}
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          <AnimatePresence initial={false}>
            {cards.map((c) => (
              <SortableCard key={c.id} card={c} flash={flashIds.has(c.id)} onOpen={() => onOpen(c)} />
            ))}
          </AnimatePresence>
        </SortableContext>

        {cards.length === 0 && !adding && (
          <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line text-[11px] text-faint">Drop cards here</div>
        )}

        {onAdd && (
          <AnimatePresence mode="wait" initial={false}>
            {adding ? (
              <motion.div key="form" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <textarea
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void submit();
                    }
                    if (e.key === "Escape") setAdding(false);
                  }}
                  onBlur={() => !title.trim() && setAdding(false)}
                  placeholder="What should be built? Enter to add"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-line-strong bg-ink-2 p-3 text-[13px] outline-none placeholder:text-faint focus:border-s-ready"
                />
              </motion.div>
            ) : (
              <motion.button
                key="btn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setAdding(true)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] text-muted transition-colors hover:bg-panel-strong hover:text-text"
              >
                <Plus className="size-3.5" /> Add feature
              </motion.button>
            )}
          </AnimatePresence>
        )}
      </div>
    </motion.section>
  );
}

export function Board({
  projectId,
  initialCards,
  onOpenCard,
  refreshKey,
}: {
  projectId: string;
  initialCards: CardDTO[];
  onOpenCard: (c: CardDTO) => void;
  refreshKey: number;
}) {
  const [cols, setCols] = useState<Columns>(() => group(initialCards));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const dragStart = useRef<StageName | null>(null);
  const dragging = useRef(false);
  const fire = useConfetti();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const all = useMemo(() => STAGES.flatMap((s) => cols[s]), [cols]);
  const active = activeId ? all.find((c) => c.id === activeId) ?? null : null;

  const celebrate = useCallback(
    (id: string) => {
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-card="${id}"]`) ?? document.querySelector(`[data-lane="DONE"]`);
        const r = el?.getBoundingClientRect();
        if (r) fire(r.left + r.width / 2, r.top + Math.min(r.height, 80) / 2);
      });
    },
    [fire],
  );

  const flash = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setFlashIds((s) => new Set([...s, ...ids]));
    setTimeout(() => setFlashIds((s) => new Set([...s].filter((x) => !ids.includes(x)))), 1400);
  }, []);

  // Poll so moves made by Claude or GitHub show up on their own.
  const latest = useRef(cols);
  latest.current = cols;
  const load = useCallback(async () => {
    if (dragging.current) return;
    const res = await fetch(`/api/projects/${projectId}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const { cards } = (await res.json()) as { cards: CardDTO[] };
    const before = new Map(STAGES.flatMap((s) => latest.current[s]).map((c) => [c.id, c]));
    const changed = cards.filter((c) => {
      const b = before.get(c.id);
      return b && (b.stage !== c.stage || b.prUrl !== c.prUrl || b.sessionUrl !== c.sessionUrl);
    });
    if (dragging.current) return;
    setCols(group(cards));
    flash(changed.map((c) => c.id));
    changed.filter((c) => c.stage === "DONE" && before.get(c.id)?.stage !== "DONE").forEach((c) => celebrate(c.id));
  }, [projectId, flash, celebrate]);

  useEffect(() => {
    setCols(group(initialCards));
  }, [initialCards]);
  useEffect(() => {
    if (refreshKey > 0) void load();
  }, [refreshKey, load]);
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && load(), 8000);
    return () => clearInterval(id);
  }, [load]);

  const onDragStart = (e: DragStartEvent) => {
    dragging.current = true;
    setActiveId(String(e.active.id));
    dragStart.current = findStage(cols, String(e.active.id));
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const from = findStage(cols, String(active.id));
    const to = findStage(cols, String(over.id));
    if (!from || !to || from === to) return;
    setCols((prev) => {
      const card = prev[from].find((c) => c.id === active.id);
      if (!card) return prev;
      const target = prev[to];
      const overIndex = target.findIndex((c) => c.id === over.id);
      const insertAt = overIndex >= 0 ? overIndex : target.length;
      return {
        ...prev,
        [from]: prev[from].filter((c) => c.id !== active.id),
        [to]: [...target.slice(0, insertAt), { ...card, stage: to }, ...target.slice(insertAt)],
      };
    });
  };

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    const id = String(active.id);
    const stage = findStage(cols, id);
    if (!over || !stage) {
      dragging.current = false;
      return;
    }
    let list = cols[stage];
    const oldIndex = list.findIndex((c) => c.id === id);
    const overIndex = list.findIndex((c) => c.id === over.id);
    if (overIndex >= 0 && overIndex !== oldIndex) list = arrayMove(list, oldIndex, overIndex);
    const index = list.findIndex((c) => c.id === id);
    const position = positionAt(list, index);
    const moved = list.map((c) => (c.id === id ? { ...c, stage, position } : c));
    setCols((prev) => ({ ...prev, [stage]: moved }));

    const original = dragStart.current;
    dragging.current = false;
    if (stage === "DONE" && original !== "DONE") celebrate(id);

    const res = await fetch(`/api/cards/${id}/move`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ stage, position }),
    }).catch(() => null);
    if (!res?.ok) void load();
  };

  const addCard = async (title: string) => {
    const res = await fetch(`/api/projects/${projectId}/cards`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) return;
    const card = (await res.json()) as CardDTO;
    setCols((prev) => ({ ...prev, BACKLOG: [...prev.BACKLOG, card] }));
    flash([card.id]);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveId(null);
        dragging.current = false;
        void load();
      }}
    >
      <div className="flex h-full gap-4 overflow-x-auto px-4 pb-6 md:overflow-visible md:px-0">
        {STAGES.map((stage, i) => (
          <Lane key={stage} stage={stage} index={i} cards={cols[stage]} flashIds={flashIds} onOpen={onOpenCard} onAdd={stage === "BACKLOG" ? addCard : undefined} />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 260, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}>
        {active ? (
          <motion.div initial={{ rotate: 0, scale: 1 }} animate={{ rotate: -3, scale: 1.05 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="cursor-grabbing">
            <CardFace card={active} lifted />
          </motion.div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
