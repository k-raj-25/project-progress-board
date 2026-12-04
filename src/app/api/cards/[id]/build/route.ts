import type { NextRequest } from "next/server";
import { boardUrl, fail, json, requireUser } from "@/lib/api";
import { serializeCard } from "@/lib/cards";
import { startBuild } from "@/lib/build";
import { RoutineError } from "@/lib/routines";
import { branchName } from "@/lib/branches";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  const force = new URL(req.url).searchParams.get("force") === "1";
  // Optional JSON body { baseBranch }. An empty body keeps the saved choice.
  const raw = (await req.json().catch(() => null)) as { baseBranch?: unknown } | null;
  let baseBranch: string | undefined;
  if (raw?.baseBranch != null && raw.baseBranch !== "") {
    const parsed = branchName.safeParse(raw.baseBranch);
    if (!parsed.success) return fail(`baseBranch: ${parsed.error.issues[0]?.message ?? "invalid"}`, 400);
    baseBranch = parsed.data;
  }
  try {
    return json(serializeCard(await startBuild(me.uid, id, boardUrl(req), force, baseBranch)));
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not start the build", e instanceof RoutineError ? e.status : 500);
  }
}
