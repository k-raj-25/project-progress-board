"use client";

import { Bot, GitPullRequest, Github, Loader2, Rocket, SquareArrowOutUpRight, Trash2, User, X, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { BranchPicker } from "./branch-picker";
import { Magnetic } from "./fx/magnetic";
import { Sparkles } from "./fx/sparkles";
import { Typewriter } from "./fx/typewriter";
import { holdFxPause } from "@/lib/fx-pause";
import { STAGES, STAGE_LABEL, type StageName } from "@/lib/stages";
import type { ActivityDTO, CardDTO } from "@/lib/types";

const STAGE_VAR: Record<StageName, string> = {
  BACKLOG: "var(--s-backlog)",
  READY: "var(--s-ready)",
  BUILDING: "var(--s-building)",
  IN_REVIEW: "var(--s-review)",
  DONE: "var(--s-done)",
};

const ACTOR_ICON: Record<string, typeof User> = { you: User, claude: Bot, github: Github, board: Zap };

function when(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function CardDrawer({
  card,
  canBuild,
  repoFullName,
  projectBaseBranch,
  onClose,
  onChanged,
  onSetupRoutine,
}: {
  card: CardDTO | null;
  canBuild: boolean;
  repoFullName: string | null;
  projectBaseBranch: string | null;
  onClose: () => void;
  onChanged: () => void;
  onSetupRoutine: () => void;
}) {
  const [detail, setDetail] = useState<(CardDTO & { activity: ActivityDTO[] }) | null>(null);
  const [draft, setDraft] = useState({ title: "", description: "", acceptance: "" });
  const [building, setBuilding] = useState(false);
  // Branch the PR targets. null = repo default; preselected from the card's last build, then the project.
  const [base, setBase] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Activity that arrives while the drawer is open gets typed out live.
  const seen = useRef<Set<string> | null>(null);

  const load = async (id: string) => {
    const res = await fetch(`/api/cards/${id}`, { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    if (!seen.current) seen.current = new Set((d.activity as ActivityDTO[]).map((a) => a.id));
    setDetail(d);
    return d as CardDTO;
  };

  useEffect(() => {
    setError(null);
    setConfirmDelete(false);
    seen.current = null;
    if (!card) return setDetail(null);
    setDraft({ title: card.title, description: card.description, acceptance: card.acceptance });
    setBase(card.baseBranch ?? projectBaseBranch);
    void load(card.id);
    const id = setInterval(() => load(card.id), 6000);
    return () => clearInterval(id);
    // projectBaseBranch only seeds the picker when a card opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card]);

  // Freeze the board's background effects while the drawer is open.
  useEffect(() => (card ? holdFxPause() : undefined), [card]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const current = detail ?? card;

  const save = async () => {
    if (!card || !draft.title.trim()) return;
    if (draft.title === current?.title && draft.description === current?.description && draft.acceptance === current?.acceptance) return;
    await fetch(`/api/cards/${card.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(draft) });
    await load(card.id);
    onChanged();
  };

  const move = async (stage: StageName) => {
    if (!card) return;
    await fetch(`/api/cards/${card.id}/move`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stage }) });
    await load(card.id);
    onChanged();
  };

  const build = async () => {
    if (!card) return;
    if (!canBuild) return onSetupRoutine();
    await save();
    setBuilding(true);
    setError(null);
    const res = await fetch(`/api/cards/${card.id}/build`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(base ? { baseBranch: base } : {}),
    });
    setBuilding(false);
    if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not start the build");
    await load(card.id);
    onChanged();
  };

  const remove = async () => {
    if (!card) return;
    await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
    onChanged();
    onClose();
  };

  return (
    <AnimatePresence>
      {card && current && (
        <>
          <motion.div key="scrim" className="fixed inset-0 z-40 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            key="drawer"
            role="dialog"
            aria-label={current.title}
            initial={{ x: "100%", opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.6 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            data-fx-live
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col border-l border-line bg-ink-2 [contain:layout_paint]"
          >
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-60" style={{ background: `radial-gradient(80% 100% at 50% 0%, color-mix(in oklab, ${STAGE_VAR[current.stage]} 25%, transparent), transparent)` }} />

            <div className="relative flex items-center justify-between px-6 pt-5">
              <span className="font-mono text-xs text-muted">{current.key}</span>
              <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-panel-strong hover:text-text" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>

            <div className="relative flex-1 overflow-y-auto px-6 pb-8">
              <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}>
                <motion.input
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  onBlur={save}
                  className="mt-2 w-full bg-transparent text-2xl font-semibold tracking-tight outline-none"
                />

                {/* Stage switcher with sliding highlight */}
                <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-4 flex flex-wrap gap-1 rounded-xl border border-line bg-panel p-1">
                  {STAGES.map((s) => (
                    <button key={s} onClick={() => move(s)} className="relative flex-1 rounded-lg px-2 py-1.5 text-[11.5px] font-medium">
                      {current.stage === s && (
                        <motion.span layoutId="stage-pill" className="absolute inset-0 rounded-lg" style={{ background: `color-mix(in oklab, ${STAGE_VAR[s]} 20%, transparent)`, boxShadow: `inset 0 0 0 1px ${STAGE_VAR[s]}` }} transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                      )}
                      <span className="relative" style={{ color: current.stage === s ? STAGE_VAR[s] : "var(--muted)" }}>
                        {STAGE_LABEL[s]}
                      </span>
                    </button>
                  ))}
                </motion.div>

                <motion.label variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-6 block">
                  <span className="text-xs font-medium text-muted">What to build</span>
                  <textarea
                    value={draft.description}
                    onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                    onBlur={save}
                    rows={6}
                    placeholder="Describe the feature. Claude gets exactly this."
                    className="mt-1.5 w-full resize-y rounded-xl border border-line bg-panel p-3 text-sm leading-relaxed outline-none placeholder:text-faint focus:border-s-ready"
                  />
                </motion.label>
                <motion.label variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-4 block">
                  <span className="text-xs font-medium text-muted">Acceptance criteria</span>
                  <textarea
                    value={draft.acceptance}
                    onChange={(e) => setDraft((d) => ({ ...d, acceptance: e.target.value }))}
                    onBlur={save}
                    rows={4}
                    placeholder={"One per line, e.g.\nExport works in Safari\nTests cover the empty state"}
                    className="mt-1.5 w-full resize-y rounded-xl border border-line bg-panel p-3 font-mono text-[12.5px] leading-relaxed outline-none placeholder:text-faint focus:border-s-ready"
                  />
                </motion.label>

                {/* Build */}
                <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-6">
                  <Magnetic strength={0.12}>
                  <motion.button
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={build}
                    disabled={building}
                    className="sheen relative flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(110deg,#ff8a3d,#ffb36b_45%,#ff6a3d)] px-4 py-3 text-sm font-semibold text-ink shadow-[0_10px_40px_-10px_#ff8a3d] disabled:opacity-70"
                  >
                    <Sparkles color="#fff6e0" density={30} speed={0.5} className="rounded-xl" pausable={false} />
                    {building ? <Loader2 className="relative size-4 animate-spin" /> : <Rocket className="relative size-4" />}
                    <span className="relative">{building ? "Starting Claude…" : !canBuild ? "Set up Claude for this project" : current.stage === "BUILDING" ? "Build again" : "Build with Claude"}</span>
                  </motion.button>
                  </Magnetic>
                  {canBuild && repoFullName && <BranchPicker repo={repoFullName} value={base} onChange={setBase} className="mt-3" />}
                  <AnimatePresence>
                    {error && (
                      <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-2 text-xs text-danger">
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {current.sessionUrl && (
                      <a href={current.sessionUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs text-muted hover:border-s-building hover:text-text">
                        <SquareArrowOutUpRight className="size-3.5" /> Claude session
                      </a>
                    )}
                    {current.prUrl && (
                      <a href={current.prUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs text-muted hover:border-s-review hover:text-text">
                        <GitPullRequest className="size-3.5" /> Pull request
                      </a>
                    )}
                  </div>
                </motion.div>

                {/* Activity */}
                <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-8">
                  <h3 className="text-xs font-medium text-muted">Activity</h3>
                  <ol className="relative mt-3 space-y-3 before:absolute before:inset-y-1 before:left-[11px] before:w-px before:bg-line">
                    <AnimatePresence initial={false}>
                      {(detail?.activity ?? []).map((a, i) => {
                        const Icon = ACTOR_ICON[a.actor] ?? Zap;
                        return (
                          <motion.li key={a.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }} className="relative flex gap-3">
                            <span className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border border-line bg-ink-2 ${a.actor === "claude" ? "text-s-building" : a.actor === "github" ? "text-s-review" : "text-muted"}`}>
                              <Icon className="size-3" />
                            </span>
                            <div className="min-w-0 pt-0.5">
                              <p className="break-words text-[13px] leading-snug">{seen.current && !seen.current.has(a.id) ? <Typewriter text={a.message} /> : a.message}</p>
                              <p className="mt-0.5 text-[10.5px] text-faint">
                                {a.actor} · {when(a.at)}
                              </p>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ol>
                </motion.div>

                <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="mt-10 border-t border-line pt-4">
                  {confirmDelete ? (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted">Delete this card for good?</span>
                      <button onClick={remove} className="rounded-lg bg-danger/15 px-2.5 py-1.5 font-medium text-danger hover:bg-danger/25">Delete</button>
                      <button onClick={() => setConfirmDelete(false)} className="rounded-lg px-2.5 py-1.5 text-muted hover:text-text">Keep</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-xs text-faint hover:text-danger">
                      <Trash2 className="size-3.5" /> Delete card
                    </button>
                  )}
                </motion.div>
              </motion.div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
