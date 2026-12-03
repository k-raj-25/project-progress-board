"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import type { AccountInfo } from "@/lib/users";
import { Modal } from "./modal";
import { CopyBox } from "./copy-box";
import { LocalhostWarning } from "./localhost-warning";

function Section({ title, children, onRotate, rotating }: { title: string; children: React.ReactNode; onRotate: () => void; rotating: boolean }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="rounded-xl border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {confirm ? (
          <span className="flex items-center gap-2 text-[11px]">
            <span className="text-muted">Old one stops working.</span>
            <button
              onClick={() => {
                setConfirm(false);
                onRotate();
              }}
              className="rounded-md bg-danger/15 px-2 py-1 font-medium text-danger hover:bg-danger/25"
            >
              Regenerate
            </button>
            <button onClick={() => setConfirm(false)} className="text-muted hover:text-text">
              Cancel
            </button>
          </span>
        ) : (
          <button onClick={() => setConfirm(true)} disabled={rotating} className="inline-flex items-center gap-1 text-[11px] text-faint hover:text-text">
            <RefreshCw className={`size-3 ${rotating ? "animate-spin" : ""}`} /> Regenerate
          </button>
        )}
      </div>
      <div className="mt-2 space-y-2 text-xs leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export function AccountDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: AccountInfo }) {
  const [info, setInfo] = useState(initial);
  const [rotating, setRotating] = useState<string | null>(null);

  const rotate = async (which: "mcp" | "usage" | "webhook") => {
    setRotating(which);
    const res = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rotate: which }) });
    if (res.ok) setInfo(await res.json());
    setRotating(null);
  };

  const shellSnippet = `export PROGRESS_BOARD_URL="${info.usageUrl.replace(/\/api\/usage$/, "")}"\nexport PROGRESS_BOARD_USAGE_TOKEN="${info.usageToken}"`;

  return (
    <Modal open={open} onClose={onClose} title="Connect Claude" wide>
      <p className="mb-4 text-xs leading-relaxed text-muted">These links and tokens are yours alone. They only reach your projects. Keep them private, and regenerate one if it leaks.</p>
      <LocalhostWarning url={info.mcpUrl} />
      <div className="space-y-3">
        <Section title="Progress Board connector" onRotate={() => rotate("mcp")} rotating={rotating === "mcp"}>
          <p>In claude.ai, open Settings → Connectors → Add custom connector and paste this link. Then attach it to your routines so Claude can move cards.</p>
          <CopyBox value={info.mcpUrl} />
          <p>For Claude Code on your computer:</p>
          <CopyBox value={`claude mcp add --transport http progress-board ${info.mcpEndpoint} --header "Authorization: Bearer ${info.mcpToken}"`} multiline />
        </Section>

        <Section title="Usage reporting" onRotate={() => rotate("usage")} rotating={rotating === "usage"}>
          <p>
            Copy <span className="font-mono">scripts/statusline-usage.sh</span> from the repo to <span className="font-mono">~/.claude/</span>, set it as your Claude Code status line, and add these to your shell profile:
          </p>
          <CopyBox value={shellSnippet} multiline />
        </Section>

        <Section title="GitHub webhook" onRotate={() => rotate("webhook")} rotating={rotating === "webhook"}>
          <p>Use the same URL and secret on every repo&apos;s webhook (Pull requests event, JSON).</p>
          <CopyBox value={info.webhookUrl} />
          <CopyBox value={info.webhookSecret} />
        </Section>
      </div>
    </Modal>
  );
}
