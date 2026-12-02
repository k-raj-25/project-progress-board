import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody } from "@/lib/api";
import { moveCard, serializeCard } from "@/lib/cards";
import { STAGES } from "@/lib/stages";

const Move = z.object({ stage: z.enum(STAGES), position: z.number().finite().optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await parseBody(req, Move);
  if ("error" in body) return body.error;
  const card = await db.card.findUnique({ where: { id } });
  if (!card) return fail("Card not found", 404);
  const updated = await moveCard(card, body.data.stage, "you", { position: body.data.position });
  return json(serializeCard(updated));
}
