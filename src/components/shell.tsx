"use client";

import { Command, Droplets, FolderKanban, Github, KeyRound, LogOut, Menu, Plus, Settings2, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CardDTO, ProjectDetail, ProjectSummary } from "@/lib/types";
import { BeamsBackground } from "./beams-background";
import { Board } from "./board";
import { CardDrawer } from "./card-drawer";
import { CommandPalette } from "./command-palette";
import { ConfettiProvider } from "./confetti";
import { NewProjectDialog } from "./new-project-dialog";
import { ProjectSettings } from "./project-settings";
import { AccountDialog } from "./account-dialog";
import type { AccountInfo } from "@/lib/users";
import { UsageGauges, type Usage } from "./usage-gauges";
import { LiquidCursor } from "./fx/liquid-cursor";
import { Magnetic } from "./fx/magnetic";
import { ScrambleText } from "./fx/scramble-text";
import { Spotlight } from "./fx/spotlight";

function AnimatedTitle({ text }: { text: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
      <ScrambleText as="h1" text={text} replayOnHover speed={24} stagger={1.6} className="title-aurora block truncate text-3xl font-semibold tracking-tight md:text-[46px] md:leading-[1.05]" />
    </motion.div>
  );
}

function Sidebar({
  projects,
  activeSlug,
  usage,
  user,
  onNew,
  onPick,
  onPalette,
  onAccount,
  trail,
  onTrail,
}: {
  projects: ProjectSummary[];
  activeSlug: string | null;
  usage: Usage;
  user: { login: string; image: string | null };
  onNew: () => void;
  onPick: (slug: string) => void;
  onPalette: () => void;
  onAccount: () => void;
  trail: boolean;
  onTrail: () => void;
}) {
  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-center gap-2.5 px-1">
        <motion.div initial={{ rotate: -20, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }} className="flex h-8 items-end gap-[3px] rounded-lg border border-line bg-ink-2 px-1.5 pb-1.5">
          {["var(--s-ready)", "var(--s-building)", "var(--s-done)"].map((c, i) => (
            <motion.span key={c} className="w-1.5 rounded-sm" style={{ background: c }} animate={{ height: [8, 16 - i * 4, 8] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }} />
          ))}
        </motion.div>
        <div>
          <p className="text-sm font-semibold leading-none">Progress Board</p>
          <p className="mt-1 text-[10.5px] text-faint">Claude builds, you ship</p>
        </div>
      </div>

      <button onClick={onPalette} className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-xs text-faint transition-colors hover:border-line-strong hover:text-muted">
        <Command className="size-3.5" /> Jump to…
        <kbd className="ml-auto rounded border border-line px-1 font-mono text-[10px]">⌘K</kbd>
      </button>

      <div className="flex items-center justify-between px-1 pt-2">
        <span className="text-[11px] font-medium text-faint">Projects</span>
        <motion.button whileHover={{ rotate: 90 }} whileTap={{ scale: 0.85 }} onClick={onNew} className="rounded-md p-1 text-muted hover:bg-panel-strong hover:text-text" aria-label="New project">
          <Plus className="size-4" />
        </motion.button>
      </div>

      <nav className="-mx-1 flex-1 space-y-0.5 overflow-y-auto px-1">
        {projects.length === 0 && <p className="px-2 text-xs text-faint">No projects yet.</p>}
        {projects.map((p, i) => {
          const active = p.slug === activeSlug;
          return (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.03 * i }}
              onClick={() => onPick(p.slug)}
              className="group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left"
            >
              {active && <motion.span layoutId="proj-active" className="absolute inset-0 rounded-xl border border-line-strong bg-panel-strong" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <FolderKanban className={`relative size-4 shrink-0 transition-colors ${active ? "text-s-ready" : "text-faint group-hover:text-muted"}`} />
              <span className="relative min-w-0 flex-1">
                <ScrambleText text={p.name} replayOnHover speed={22} stagger={1.2} className={`block truncate text-[13px] ${active ? "text-text" : "text-muted group-hover:text-text"}`} />
              </span>
              {p.building > 0 && (
                <span className="relative flex size-2" title={`${p.building} building`}>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-s-building opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-s-building" />
                </span>
              )}
              <span className="relative font-mono text-[10.5px] text-faint">{p.cards}</span>
            </motion.button>
          );
        })}
      </nav>

      <UsageGauges initial={usage} />

      <div className="flex items-center gap-2 px-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny GitHub avatar */}
        {user.image ? <img src={user.image} alt="" className="size-6 rounded-full" /> : <Github className="size-5 text-muted" />}
        <span className="truncate text-xs text-muted">{user.login}</span>
        <button onClick={onTrail} className={`ml-auto rounded-md p-1 hover:text-text ${trail ? "text-s-ready" : "text-faint"}`} aria-label="Liquid cursor trail" aria-pressed={trail} title={trail ? "Turn off cursor trail" : "Turn on cursor trail"}>
          <Droplets className="size-3.5" />
        </button>
        <button onClick={onAccount} className=" rounded-md p-1 text-faint hover:text-text" aria-label="Connect Claude" title="Connect Claude">
          <KeyRound className="size-3.5" />
        </button>
        <button onClick={() => signOut({ callbackUrl: "/signin" })} className="rounded-md p-1 text-faint hover:text-text" aria-label="Sign out">
          <LogOut className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Shell({
  projects,
  project,
  cards,
  usage,
  account,
  user,
}: {
  projects: ProjectSummary[];
  project: ProjectDetail | null;
  cards: CardDTO[];
  usage: Usage;
  account: AccountInfo;
  user: { login: string; image: string | null };
}) {
  const router = useRouter();
  const [openCard, setOpenCard] = useState<CardDTO | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [trail, setTrail] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("pb-trail") === "off") setTrail(false);
    } catch {}
  }, []);
  const toggleTrail = () =>
    setTrail((t) => {
      try {
        localStorage.setItem("pb-trail", t ? "off" : "on");
      } catch {}
      return !t;
    });
  const [refreshKey, setRefreshKey] = useState(0);

  const pick = useCallback(
    (slug: string) => {
      setNavOpen(false);
      router.push(`/p/${slug}`);
    },
    [router],
  );
  const changed = useCallback(() => {
    setRefreshKey((k) => k + 1);
    router.refresh();
  }, [router]);

  const canBuild = Boolean(project?.routineId && project?.hasRoutineToken);
  const done = cards.filter((c) => c.stage === "DONE").length;
  const pct = cards.length ? Math.round((done / cards.length) * 100) : 0;
  const memoCards = useMemo(() => cards, [cards]);

  const sidebar = (
    <Sidebar projects={projects} activeSlug={project?.slug ?? null} usage={usage} user={user} onNew={() => setNewOpen(true)} onPick={pick} onPalette={() => setPaletteOpen(true)} onAccount={() => (setNavOpen(false), setAccountOpen(true))} trail={trail} onTrail={toggleTrail} />
  );

  return (
    <ConfettiProvider>
      <BeamsBackground />
      <Spotlight />
      <LiquidCursor enabled={trail} />
      <div className="flex h-dvh">
        <aside className="hidden w-[272px] shrink-0 border-r border-line bg-ink/40 backdrop-blur-xl md:block">{sidebar}</aside>

        <AnimatePresence>
          {navOpen && (
            <>
              <motion.div className="fixed inset-0 z-40 bg-black/60 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setNavOpen(false)} />
              <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 300, damping: 32 }} className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-line bg-ink-2 md:hidden">
                <button onClick={() => setNavOpen(false)} className="absolute right-3 top-3 rounded-md p-1 text-muted" aria-label="Close menu">
                  <X className="size-4" />
                </button>
                {sidebar}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3 md:hidden">
            <button onClick={() => setNavOpen(true)} className="rounded-md p-1 text-muted" aria-label="Open menu">
              <Menu className="size-5" />
            </button>
            <span className="text-sm font-semibold">Progress Board</span>
          </div>

          {project ? (
            <>
              <header className="px-4 pb-6 pt-6 md:px-8 md:pt-10">
                <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
                  <div className="min-w-0 basis-full md:basis-auto md:flex-1">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-2 flex flex-wrap items-center gap-2">
                      {project.repoFullName && (
                        <a href={`https://github.com/${project.repoFullName}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-panel px-2.5 py-1 font-mono text-[11px] text-muted hover:text-text">
                          <Github className="size-3" /> {project.repoFullName}
                        </a>
                      )}
                      <button
                        onClick={() => setSettingsOpen(true)}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] ${canBuild ? "border-s-done/30 bg-s-done/10 text-s-done" : "border-s-building/40 bg-s-building/10 text-s-building"}`}
                      >
                        <span className="relative flex size-1.5">
                          <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 ${canBuild ? "bg-s-done" : "bg-s-building"}`} />
                          <span className={`relative inline-flex size-1.5 rounded-full ${canBuild ? "bg-s-done" : "bg-s-building"}`} />
                        </span>
                        {canBuild ? "Claude connected" : "Set up Claude"}
                      </button>
                    </motion.div>
                    <AnimatedTitle text={project.name} />
                    {project.description && <p className="mt-2 max-w-2xl text-sm text-muted">{project.description}</p>}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-44">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-muted">Shipped</span>
                        <span className="font-mono tabular-nums">
                          {done}/{cards.length}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-panel-strong">
                        <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,var(--s-ready),var(--s-done))]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
                      </div>
                    </div>
                    <Magnetic strength={0.4}>
                    <motion.button whileHover={{ rotate: 45 }} whileTap={{ scale: 0.9 }} onClick={() => setSettingsOpen(true)} className="rounded-xl border border-line bg-panel p-2.5 text-muted hover:text-text" aria-label="Project settings">
                      <Settings2 className="size-4" />
                    </motion.button>
                    </Magnetic>
                  </div>
                </div>
              </header>
              <div className="flex-1 md:px-8">
                <Board key={project.id} projectId={project.id} initialCards={memoCards} onOpenCard={setOpenCard} refreshKey={refreshKey} />
              </div>
              <ProjectSettings
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                project={project}
                account={account}
                onSaved={() => router.refresh()}
                onOpenAccount={() => (setSettingsOpen(false), setAccountOpen(true))}
                onDeleted={() => {
                  setSettingsOpen(false);
                  router.push("/");
                  router.refresh();
                }}
              />
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="max-w-md text-center">
                <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="mx-auto mb-6 flex h-20 w-28 items-end justify-center gap-2 rounded-2xl border border-line bg-panel p-3 backdrop-blur-xl">
                  {["var(--s-backlog)", "var(--s-ready)", "var(--s-building)", "var(--s-review)", "var(--s-done)"].map((c, i) => (
                    <motion.span key={c} className="w-3 rounded" style={{ background: c, boxShadow: `0 0 14px ${c}` }} animate={{ height: [14, 40 - i * 4, 14] }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.15 }} />
                  ))}
                </motion.div>
                <h1 className="text-3xl font-semibold tracking-tight">Start your first project</h1>
                <p className="mt-2 text-sm text-muted">Import a GitHub repo, add feature cards, and let Claude build them while you watch the pipeline move.</p>
                <Magnetic className="mt-6 inline-block" strength={0.35}>
                <button onClick={() => setNewOpen(true)} className="sheen inline-flex items-center gap-2 rounded-xl bg-text px-5 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03] active:scale-[0.97]">
                  <Plus className="size-4" /> New project
                </button>
                </Magnetic>
              </motion.div>
            </div>
          )}
        </main>
      </div>

      <CardDrawer card={openCard} canBuild={canBuild} onClose={() => setOpenCard(null)} onChanged={changed} onSetupRoutine={() => (setOpenCard(null), setSettingsOpen(true))} />
      <NewProjectDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreated={(slug) => {
          setNewOpen(false);
          router.push(`/p/${slug}`);
          router.refresh();
        }}
      />
      <AccountDialog open={accountOpen} onClose={() => setAccountOpen(false)} initial={account} />
      <CommandPalette open={paletteOpen} setOpen={setPaletteOpen} projects={projects} cards={cards} onProject={pick} onCard={setOpenCard} />
    </ConfettiProvider>
  );
}
