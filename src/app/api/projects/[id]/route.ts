import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody } from "@/lib/api";
import { serializeCard } from "@/lib/cards";
import { encrypt } from "@/lib/crypto";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const project = await db.project.findUnique({
    where: { id },
    include: { cards: { orderBy: { position: "asc" } } },
  });
  if (!project) return fail("Project not found", 404);
  return json({ cards: project.cards.map(serializeCard) });
}

const Patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().max(2000).optional(),
  repoFullName: z.string().trim().regex(/^[\w.-]+\/[\w.-]+$/, "use owner/name").nullable().optional(),
  routineId: z.string().trim().regex(/^trig_\w+$/, "routine ids start with trig_").nullable().optional(),
  // Write-only. Empty string or null clears it; omit to keep the current one.
  routineToken: z.string().trim().nullable().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await parseBody(req, Patch);
  if ("error" in body) return body.error;
  const { routineToken, ...rest } = body.data;
  const data: Record<string, unknown> = { ...rest };
  if (routineToken !== undefined) data.routineToken = routineToken ? encrypt(routineToken) : null;
  const project = await db.project.update({ where: { id }, data }).catch(() => null);
  if (!project) return fail("Project not found", 404);
  return json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await db.project.delete({ where: { id } }).catch(() => null);
  return json({ ok: true });
}
