import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody } from "@/lib/api";
import { logActivity, serializeCard } from "@/lib/cards";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const card = await db.card.findUnique({
    where: { id },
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

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await parseBody(req, Patch);
  if ("error" in body) return body.error;
  const card = await db.card.update({ where: { id }, data: body.data }).catch(() => null);
  if (!card) return fail("Card not found", 404);
  await logActivity(card.id, "you", "Edited details");
  return json(serializeCard(card));
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await db.card.delete({ where: { id } }).catch(() => null);
  return json({ ok: true });
}
