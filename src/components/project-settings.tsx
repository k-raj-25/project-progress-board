"use client";

import { ExternalLink, KeyRound, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ROUTINE_PROMPT } from "@/lib/routine-prompt";
import type { ProjectDetail } from "@/lib/types";
import type { AccountInfo } from "@/lib/users";
import { BranchPicker } from "./branch-picker";
import { CopyBox } from "./copy-box";
import { LocalhostWarning } from "./localhost-warning";
import { Field, Modal, inputCls, primaryBtn } from "./modal";

export { CopyBox };

const hint = "text-xs leading-relaxed text-muted";

function B({ children }: { children: React.ReactNode }) {
  return <span className="font-medium text-text">{children}</span>;
}

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="inline-flex items-center gap-0.5 text-s-ready underline-offset-2 hover:underline" href={href} target="_blank" rel="noreferrer">
      {children}
      <ExternalLink className="size-3" />
    </a>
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
  const [form, setForm] = useState({ name: project.name, repoFullName: project.repoFullName ?? "", baseBranch: project.baseBranch, routineId: project.routineId ?? "", routineToken: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ name: project.name, repoFullName: project.repoFullName ?? "", baseBranch: project.baseBranch, routineId: project.routineId ?? "", routineToken: "" });
      setMsg(null);
      setConfirmDelete(false);
    }
  }, [open, project]);

  const save = async () => {
    setBusy(true);
    const body: Record<string, unknown> = {
      name: form.name,
      repoFullName: form.repoFullName.trim() || null,
      // A branch picked for one repo means nothing for another.
      baseBranch: form.repoFullName.trim() === (project.repoFullName ?? "") ? form.baseBranch : null,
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
      {project.repoFullName && form.repoFullName.trim() === project.repoFullName && (
        <div className="mt-4">
          <BranchPicker repo={project.repoFullName} value={form.baseBranch} onChange={(b) => setForm({ ...form, baseBranch: b })} allowDefault label="Pull requests go into" />
          <p className="mt-1.5 text-xs text-faint">The default for new builds. You can still pick another branch on each card before you press Build.</p>
        </div>
      )}

      <h3 className="mb-3 mt-7 flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="size-4 text-s-building" /> Let Claude build cards
      </h3>
      <p className="mb-4 text-xs leading-relaxed text-muted">
        Do this once per project. It takes about five minutes. When it&apos;s done, the Build button on a card starts Claude on this repo, and Claude moves the card
        when the pull request is ready.
      </p>
      <LocalhostWarning url={account.mcpUrl} />

      <Step n={1} title="Add the Progress Board connector to claude.ai (once for all projects)">
        <p className={hint}>
          Open <Ext href="https://claude.ai/settings/connectors">claude.ai → Settings → Connectors</Ext> and click <B>Add custom connector</B>. Type{" "}
          <B>Progress Board</B> as the name, paste this link as the URL, and click <B>Add</B>. Skip this step if you already did it for another project.
        </p>
        <CopyBox value={account.mcpUrl} />
      </Step>

      <Step n={2} title="Open a new scheduled task">
        <p className={hint}>
          Go to <Ext href="https://claude.ai/code/routines">claude.ai/code/routines</Ext> and click <B>New</B>. A window called <B>New scheduled task</B> opens.
          Fill it in with steps 3 to 7.
        </p>
      </Step>

      <Step n={3} title="Name">
        <p className={hint}>Paste this into the Name box:</p>
        <CopyBox value={`Build cards · ${form.name || project.name}`} mono={false} />
      </Step>

      <Step n={4} title="Instructions">
        <p className={hint}>Paste this into the big Instructions box. Leave the model as it is.</p>
        <CopyBox value={ROUTINE_PROMPT} multiline mono={false} />
      </Step>

      <Step n={5} title="Trigger: add an API trigger">
        <p className={hint}>
          In the Trigger row, click the <B>+</B> on the right and choose <B>API</B>. If there is a Schedule trigger too, remove it, or set it to a time you
          like. A scheduled run has no card, so Claude just stops.
        </p>
        <p className={hint}>
          The API trigger shows an id that starts with <span className="font-mono">trig_</span> and a <B>Generate token</B> button. Generate the token and copy
          it right away, because it is shown only once. Paste both into step 9. If you only see them after saving, click <B>Create</B> first and then open the
          task again.
        </p>
      </Step>

      <Step n={6} title="Repository">
        <p className={hint}>
          Open the Repository dropdown (it says <B>None</B>) and pick <B>{form.repoFullName || "this project's repo"}</B>.
          {!form.repoFullName && " Fill in the GitHub repo box at the top of this window too."} Leave Cloud environment on Default.
        </p>
      </Step>

      <Step n={7} title="Advanced settings → Connectors">
        <p className={hint}>
          Click <B>Advanced settings</B>, stay on the <B>Connectors</B> tab, and switch on <B>Progress Board</B>. This lets Claude comment on the card and move it
          to In review. Then click <B>Create</B>.
        </p>
      </Step>

      <Step n={8} title="Check the repo on GitHub">
        <p className={hint}>
          Make sure the Claude GitHub app can reach <span className="font-mono">{form.repoFullName || "the repo"}</span>. If claude.ai asks you to install or
          grant access, follow its prompt.
        </p>
      </Step>

      <Step n={9} title="Paste the trigger id and token here, then click Save settings">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Trigger id">
            <input value={form.routineId} onChange={(e) => setForm({ ...form, routineId: e.target.value })} placeholder="trig_…" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="Token">
            <input
              type="password"
              value={form.routineToken}
              onChange={(e) => setForm({ ...form, routineToken: e.target.value })}
              placeholder={project.hasRoutineToken ? "Token saved. Paste to replace" : "sk-ant-oat01-…"}
              className={`${inputCls} font-mono`}
            />
          </Field>
        </div>
        <p className={hint}>Then open any card in this project and press Build. The card moves to Building and a link to Claude&apos;s session appears on it.</p>
      </Step>

      <Step n={10} title="Optional: GitHub webhook as a safety net">
        <p className={hint}>
          If Claude ever forgets to move a card, this does it for you. On GitHub, open{" "}
          <Ext href={form.repoFullName ? `https://github.com/${form.repoFullName}/settings/hooks/new` : "https://github.com"}>the repo&apos;s Settings → Webhooks → Add webhook</Ext>.
          Paste the first value as <B>Payload URL</B>, set <B>Content type</B> to <span className="font-mono">application/json</span>, paste the second value as{" "}
          <B>Secret</B>, choose <B>Let me select individual events</B>, tick only <B>Pull requests</B>, and click <B>Add webhook</B>.
        </p>
        <CopyBox value={account.webhookUrl} />
        <CopyBox value={account.webhookSecret} />
      </Step>

      <button type="button" onClick={onOpenAccount} className="text-xs font-medium text-s-ready hover:underline">
        All your links and tokens (usage reporting, Claude Code on your computer) are in account settings
      </button>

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
