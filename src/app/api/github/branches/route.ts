import type { NextRequest } from "next/server";
import { fail, json, userToken } from "@/lib/api";

const REPO = /^[\w.-]+\/[\w.-]+$/;
const MAX_PAGES = 5;

/** Lists a repo's branches with its default branch first, for picking a PR base. */
export async function GET(req: NextRequest) {
  const token = await userToken(req);
  if (!token?.githubToken) return fail("Sign in again to let the board read your GitHub branches.", 401);
  const repo = new URL(req.url).searchParams.get("repo") ?? "";
  if (!REPO.test(repo)) return fail("repo must look like owner/name", 400);

  const gh = (path: string) =>
    fetch(`https://api.github.com/repos/${repo}${path}`, {
      headers: { authorization: `Bearer ${token.githubToken}`, accept: "application/vnd.github+json" },
      cache: "no-store",
    });

  const info = await gh("");
  if (info.status === 404) return fail(`GitHub can't find ${repo}, or your sign-in can't see it.`, 404);
  if (!info.ok) return fail(`GitHub returned ${info.status}`, 502);
  const defaultBranch = ((await info.json()) as { default_branch: string }).default_branch;

  const names: string[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await gh(`/branches?per_page=100&page=${page}`);
    if (!res.ok) return fail(`GitHub returned ${res.status}`, 502);
    const batch = (await res.json()) as { name: string }[];
    names.push(...batch.map((b) => b.name));
    if (batch.length < 100) break;
  }

  const rest = names.filter((n) => n !== defaultBranch).sort((a, b) => a.localeCompare(b));
  return json({ defaultBranch, branches: [defaultBranch, ...rest] });
}
