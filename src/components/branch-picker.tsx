"use client";

import { ChevronDown, GitBranch } from "lucide-react";
import { useEffect, useState } from "react";

export type Branches = { defaultBranch: string; branches: string[] };

// One fetch per repo per page load; the drawer opens and closes a lot.
const cache = new Map<string, Promise<Branches | { error: string }>>();

function fetchBranches(repo: string) {
  let p = cache.get(repo);
  if (!p) {
    p = fetch(`/api/github/branches?repo=${encodeURIComponent(repo)}`, { cache: "no-store" }).then(async (res) => {
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        cache.delete(repo);
        return { error: (body as { error?: string }).error ?? "Could not load branches" };
      }
      return body as Branches;
    });
    cache.set(repo, p);
  }
  return p;
}

/** The repo's branches, default first. `null` while loading or with no repo. */
export function useBranches(repo: string | null | undefined) {
  const [state, setState] = useState<{ repo: string; data: Branches | null; error: string | null } | null>(null);
  useEffect(() => {
    if (!repo) return;
    let live = true;
    void fetchBranches(repo).then((r) => {
      if (live) setState("error" in r ? { repo, data: null, error: r.error } : { repo, data: r, error: null });
    });
    return () => {
      live = false;
    };
  }, [repo]);
  const current = state && state.repo === repo ? state : null;
  return { branches: current?.data ?? null, error: current?.error ?? null, loading: Boolean(repo) && !current };
}

/**
 * A native select of the repo's branches. `value` null means "the default
 * branch"; with `allowDefault` that is its own option, so a project can keep
 * following the repo if its default branch is ever renamed.
 */
export function BranchPicker({
  repo,
  value,
  onChange,
  allowDefault = false,
  className = "",
  label = "Pull request into",
}: {
  repo: string | null | undefined;
  value: string | null;
  onChange: (branch: string | null) => void;
  allowDefault?: boolean;
  className?: string;
  label?: string;
}) {
  const { branches, error, loading } = useBranches(repo);
  const names = branches?.branches ?? [];
  // A saved branch that no longer exists on GitHub still shows, so the choice isn't silently lost.
  const options = value && !names.includes(value) ? [value, ...names] : names;
  const selected = value ?? (allowDefault ? "" : (branches?.defaultBranch ?? ""));

  return (
    <label title={error ?? undefined} className={`flex min-w-0 items-center gap-2 text-xs text-muted ${className}`}>
      <GitBranch className="size-3.5 shrink-0" />
      <span className="shrink-0">{label}</span>
      <span className="relative min-w-0 flex-1">
        <select
          value={selected}
          disabled={!repo || loading || (!branches && !value)}
          onChange={(e) => onChange(e.target.value || null)}
          aria-label={label}
          className="w-full min-w-0 appearance-none truncate rounded-lg border border-line bg-panel py-1.5 pl-2.5 pr-7 font-mono text-[12px] text-text outline-none focus:border-s-ready disabled:opacity-60"
        >
          {allowDefault && <option value="">{branches ? `Repo default (${branches.defaultBranch})` : "Repo default"}</option>}
          {!allowDefault && !value && !branches && <option value="">{loading ? "Loading branches…" : "Repo default"}</option>}
          {options.map((b) => (
            <option key={b} value={b}>
              {b}
              {b === branches?.defaultBranch ? " (default)" : ""}
              {branches && !names.includes(b) ? " (not found on GitHub)" : ""}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2" />
      </span>
      {error && <span className="shrink-0 text-faint">(branches unavailable)</span>}
    </label>
  );
}
