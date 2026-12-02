import type { NextRequest } from "next/server";
import { boardUrl, fail, json, requireUser } from "@/lib/api";
import { serializeCard } from "@/lib/cards";
import { startBuild } from "@/lib/build";
import { RoutineError } from "@/lib/routines";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  const force = new URL(req.url).searchParams.get("force") === "1";
  try {
    return json(serializeCard(await startBuild(me.uid, id, boardUrl(req), force)));
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not start the build", e instanceof RoutineError ? e.status : 500);
  }
}
