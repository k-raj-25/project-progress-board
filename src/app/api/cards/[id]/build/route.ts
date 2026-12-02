import { boardUrl, fail, json } from "@/lib/api";
import { serializeCard } from "@/lib/cards";
import { startBuild } from "@/lib/build";
import { RoutineError } from "@/lib/routines";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const force = new URL(req.url).searchParams.get("force") === "1";
  try {
    return json(serializeCard(await startBuild(id, boardUrl(req), force)));
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not start the build", e instanceof RoutineError ? e.status : 500);
  }
}
