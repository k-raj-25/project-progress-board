import type { NextRequest } from "next/server";
import { fail, json, userToken } from "@/lib/api";

/** Lists the signed-in user's GitHub repos, most recently pushed first, for project import. */
export async function GET(req: NextRequest) {
  const token = await userToken(req);
  if (!token?.githubToken) return fail("Sign in again to let the board read your GitHub repos.", 401);
  const res = await fetch(
    "https://api.github.com/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member",
    { headers: { authorization: `Bearer ${token.githubToken}`, accept: "application/vnd.github+json" }, cache: "no-store" },
  );
  if (!res.ok) return fail(`GitHub returned ${res.status}`, 502);
  const repos = (await res.json()) as { full_name: string; name: string; description: string | null; private: boolean; pushed_at: string }[];
  return json(repos.map((r) => ({ fullName: r.full_name, name: r.name, description: r.description ?? "", private: r.private, pushedAt: r.pushed_at })));
}
