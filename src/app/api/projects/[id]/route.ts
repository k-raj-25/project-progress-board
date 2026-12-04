import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody, requireUser } from "@/lib/api";
import { ownedProject, serializeCard } from "@/lib/cards";
import { encrypt } from "@/lib/crypto";
import { branchName } from "@/lib/branches";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  const project = await db.project.findFirst({
    where: { id, userId: me.uid },
    include: { cards: { orderBy: { position: "asc" } } },
  });
  if (!project) return fail("Project not found", 404);
  return json({ cards: project.cards.map(serializeCard) });
}

const Patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().max(2000).optional(),
  repoFullName: z.string().trim().regex(/^[\w.-]+\/[\w.-]+$/, "use owner/name").nullable().optional(),
  // null means "use the repo's default branch".
  baseBranch: branchName.nullable().optional(),
  routineId: z.string().trim().regex(/^trig_\w+$/, "routine ids start with trig_").nullable().optional(),
  // Write-only. Empty string or null clears it; omit to keep the current one.
  routineToken: z.string().trim().nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  if (!(await ownedProject(me.uid, id))) return fail("Project not found", 404);
  const body = await parseBody(req, Patch);
  if ("error" in body) return body.error;
  const { routineToken, ...rest } = body.data;
  const data: Record<string, unknown> = { ...rest };
  if (routineToken !== undefined) data.routineToken = routineToken ? encrypt(routineToken) : null;
  await db.project.update({ where: { id }, data });
  return json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  await db.project.deleteMany({ where: { id, userId: me.uid } });
  return json({ ok: true });
}
