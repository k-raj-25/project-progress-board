import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody, requireUser } from "@/lib/api";
import { logActivity, ownedCard, serializeCard } from "@/lib/cards";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  const card = await db.card.findFirst({
    where: { id, project: { userId: me.uid } },
    include: { activity: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!card) return fail("Card not found", 404);
  return json({
    ...serializeCard(card),
    activity: card.activity.map((a) => ({ id: a.id, actor: a.actor, message: a.message, at: a.createdAt.toISOString() })),
  });
}

const Patch = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(20_000).optional(),
  acceptance: z.string().max(20_000).optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  if (!(await ownedCard(me.uid, id))) return fail("Card not found", 404);
  const body = await parseBody(req, Patch);
  if ("error" in body) return body.error;
  const card = await db.card.update({ where: { id }, data: body.data });
  await logActivity(card.id, "you", "Edited details");
  return json(serializeCard(card));
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  await db.card.deleteMany({ where: { id, project: { userId: me.uid } } });
  return json({ ok: true });
}
