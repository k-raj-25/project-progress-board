"use client";

import { Check, Copy, KeyRound, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ROUTINE_PROMPT } from "@/lib/routine-prompt";
import type { ProjectDetail } from "@/lib/types";
import type { AccountInfo } from "@/lib/users";
import { Field, Modal, inputCls, primaryBtn } from "./modal";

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

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line-strong font-mono text-[11px] text-muted">{n}</span>
      <div className="min-w-0 flex-1 space-y-2 pb-5">
        <p className="text-sm font-medium">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function ProjectSettings({
  open,
  onClose,
  project,
  account,
  onSaved,
  onOpenAccount,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  project: ProjectDetail;
  account: AccountInfo;
  onSaved: () => void;
  onOpenAccount: () => void;
  onDeleted: () => void;
}) {
  const [form, setForm] = useState({ name: project.name, repoFullName: project.repoFullName ?? "", routineId: project.routineId ?? "", routineToken: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ name: project.name, repoFullName: project.repoFullName ?? "", routineId: project.routineId ?? "", routineToken: "" });
      setMsg(null);
      setConfirmDelete(false);
    }
  }, [open, project]);

  const save = async () => {
    setBusy(true);
    const body: Record<string, unknown> = {
      name: form.name,
      repoFullName: form.repoFullName.trim() || null,
      routineId: form.routineId.trim() || null,
    };
    if (form.routineToken.trim()) body.routineToken = form.routineToken.trim();
    const res = await fetch(`/api/projects/${project.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: ((await res.json()) as { error: string }).error });
    setMsg({ ok: true, text: "Saved" });
    setForm((f) => ({ ...f, routineToken: "" }));
    onSaved();
  };

  const remove = async () => {
    await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    onDeleted();
  };

  return (
    <Modal open={open} onClose={onClose} title={`${project.name} settings`} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
        </Field>
        <Field label="GitHub repo">
          <input value={form.repoFullName} onChange={(e) => setForm({ ...form, repoFullName: e.target.value })} placeholder="owner/name" className={`${inputCls} font-mono`} />
        </Field>
      </div>

      <h3 className="mb-3 mt-7 flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="size-4 text-s-building" /> Let Claude build cards
      </h3>
      <Step n={1} title="Create a routine for this repo">
        <p className="text-xs leading-relaxed text-muted">
          Open{" "}
          <a className="text-s-ready underline-offset-2 hover:underline" href="https://claude.ai/code/routines" target="_blank" rel="noreferrer">
            claude.ai/code/routines
          </a>
          , create a routine on <span className="font-mono">{form.repoFullName || "this repo"}</span>, add the Progress Board connector, and paste this as its prompt:
        </p>
        <CopyBox value={ROUTINE_PROMPT} multiline mono={false} />
      </Step>
      <Step n={2} title="Add an API trigger and paste its id and token">
        <p className="text-xs leading-relaxed text-muted">In the routine, choose Add another trigger, then API, then Generate token. The token is shown once.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={form.routineId} onChange={(e) => setForm({ ...form, routineId: e.target.value })} placeholder="trig_…" className={`${inputCls} font-mono`} />
          <input
            type="password"
            value={form.routineToken}
            onChange={(e) => setForm({ ...form, routineToken: e.target.value })}
            placeholder={project.hasRoutineToken ? "Token saved. Paste to replace" : "sk-ant-oat01-…"}
            className={`${inputCls} font-mono`}
          />
        </div>
      </Step>
      <Step n={3} title="Optional: GitHub webhook as a safety net">
        <p className="text-xs leading-relaxed text-muted">
          In the repo&apos;s Settings → Webhooks, add this URL with content type <span className="font-mono">application/json</span>, the secret below, and the Pull requests event. PRs mentioning a card key then move it to In review, and merging moves it to Done.
        </p>
        <CopyBox value={account.webhookUrl} />
        <CopyBox value={account.webhookSecret} />
      </Step>

      <div className="rounded-xl border border-line bg-panel p-4">
        <p className="text-sm font-medium">Haven&apos;t added the Progress Board connector yet?</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">Your personal connector link is in your account settings. Add it to claude.ai once and attach it to each routine.</p>
        <button type="button" onClick={onOpenAccount} className="mt-2 text-xs font-medium text-s-ready hover:underline">
          Open account settings
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={busy} className={primaryBtn}>
          Save settings
        </button>
        <AnimatePresence>
          {msg && (
            <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className={`text-xs ${msg.ok ? "text-s-done" : "text-danger"}`}>
              {msg.text}
            </motion.span>
          )}
        </AnimatePresence>
        <span className="ml-auto">
          {confirmDelete ? (
            <span className="flex items-center gap-2 text-xs">
              <span className="text-muted">Delete project and all its cards?</span>
              <button onClick={remove} className="rounded-lg bg-danger/15 px-2.5 py-1.5 font-medium text-danger hover:bg-danger/25">Delete</button>
              <button onClick={() => setConfirmDelete(false)} className="text-muted hover:text-text">Keep</button>
            </span>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-xs text-faint hover:text-danger">
              <Trash2 className="size-3.5" /> Delete project
            </button>
          )}
        </span>
      </div>
    </Modal>
  );
}
