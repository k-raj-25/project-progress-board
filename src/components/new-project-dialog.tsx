"use client";

import { Github, Lock, Search } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Field, Modal, inputCls, primaryBtn } from "./modal";

type Repo = { fullName: string; name: string; description: string; private: boolean };

export function NewProjectDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (slug: string) => void }) {
  const [tab, setTab] = useState<"github" | "manual">("github");
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || repos) return;
    fetch("/api/github/repos")
      .then(async (r) => (r.ok ? setRepos(await r.json()) : setRepoError(((await r.json()) as { error: string }).error)))
      .catch(() => setRepoError("Couldn't reach GitHub"));
  }, [open, repos]);

  const filtered = useMemo(() => (repos ?? []).filter((r) => r.fullName.toLowerCase().includes(q.toLowerCase())).slice(0, 40), [repos, q]);

  const create = async (body: { name: string; repoFullName?: string; description?: string }) => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) return setError(((await res.json()) as { error: string }).error);
    const { slug } = (await res.json()) as { slug: string };
    setName("");
    setRepo("");
    onCreated(slug);
  };

  return (
    <Modal open={open} onClose={onClose} title="New project">
      <div className="mb-4 flex gap-1 rounded-xl border border-line bg-panel p-1 text-xs font-medium">
        {(["github", "manual"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className="relative flex-1 rounded-lg py-1.5">
            {tab === t && <motion.span layoutId="np-tab" className="absolute inset-0 rounded-lg bg-panel-strong" />}
            <span className={`relative ${tab === t ? "text-text" : "text-muted"}`}>{t === "github" ? "Import from GitHub" : "Create by hand"}</span>
          </button>
        ))}
      </div>

      {tab === "github" ? (
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your repos" className={`${inputCls} pl-9`} />
          </div>
          <div className="mt-3 max-h-80 space-y-1 overflow-y-auto">
            {repoError && <p className="p-3 text-xs text-danger">{repoError}</p>}
            {!repos && !repoError && Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-panel" style={{ animationDelay: `${i * 80}ms` }} />)}
            {filtered.map((r, i) => (
              <motion.button
                key={r.fullName}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i, 12) * 0.02 }}
                disabled={busy}
                onClick={() => create({ name: r.name, repoFullName: r.fullName, description: r.description })}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-panel-strong"
              >
                <Github className="size-4 shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="truncate">{r.fullName}</span>
                    {r.private && <Lock className="size-3 text-faint" />}
                  </span>
                  {r.description && <span className="block truncate text-[11px] text-faint">{r.description}</span>}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) void create({ name, repoFullName: repo || undefined });
          }}
        >
          <Field label="Name">
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="My new app" className={inputCls} />
          </Field>
          <Field label="GitHub repo" hint="owner/name. Needed for Claude to build features in the cloud.">
            <input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="k-raj-25/my-new-app" className={`${inputCls} font-mono`} />
          </Field>
          <button disabled={busy || !name.trim()} className={`${primaryBtn} w-full`}>
            Create project
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-xs text-danger">{error}</p>}
    </Modal>
  );
}
