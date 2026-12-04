import type { Card, Project } from "@prisma/client";
import { decrypt } from "./crypto";
import { cardKey } from "./stages";

const API = "https://api.anthropic.com/v1/claude_code/routines";

export class RoutineError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

/** The per-run text passed to the routine, on top of the routine's saved prompt. */
export function buildBrief(project: Project, card: Card, boardUrl: string, baseBranch: string | null = null): string {
  const key = cardKey(card.number);
  return [
    `Board card ${key}: ${card.title}`,
    project.repoFullName ? `Repository: ${project.repoFullName}` : "",
    `Base branch: ${baseBranch ?? "(the repository's default branch)"}`,
    "",
    "## What to build",
    card.description || "(no description given; infer from the title)",
    card.acceptance ? `\n## Acceptance criteria\n${card.acceptance}` : "",
    "",
    "## How to report back",
    baseBranch
      ? `- Create your branch from \`${baseBranch}\` and open the pull request against \`${baseBranch}\`, not the repository's default branch.`
      : "- Create your branch from the repository's default branch and open the pull request against it.",
    `- Work on a branch named \`${key.toLowerCase()}-<short-slug>\` and open a pull request whose title starts with "[${key}]".`,
    `- If the "Progress Board" connector is available, call comment_on_card("${key}", ...) with short progress notes,`,
    `  then move_card("${key}", "IN_REVIEW") once the pull request is open.`,
    `- If you cannot finish, call move_card("${key}", "READY") with a note on what blocked you.`,
    `- Board: ${boardUrl}`,
  ]
    .filter((l) => l !== undefined)
    .join("\n");
}

export async function fireRoutine(project: Project, text: string) {
  if (!project.routineId || !project.routineToken) {
    throw new RoutineError("This project has no Claude routine set up yet. Add one in project settings.", 400);
  }
  const res = await fetch(`${API}/${encodeURIComponent(project.routineId)}/fire`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${decrypt(project.routineToken)}`,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ text: text.slice(0, 65_000) }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    claude_code_session_id?: string;
    claude_code_session_url?: string;
    error?: { message?: string };
  };
  if (!res.ok) {
    const reason =
      res.status === 429
        ? `Routine rate limit hit. Try again in ${res.headers.get("retry-after") ?? "a few"} seconds.`
        : body.error?.message ?? `Routine API returned ${res.status}`;
    throw new RoutineError(reason, res.status === 401 || res.status === 403 ? 400 : 502);
  }
  return { sessionId: body.claude_code_session_id ?? null, sessionUrl: body.claude_code_session_url ?? null };
}
