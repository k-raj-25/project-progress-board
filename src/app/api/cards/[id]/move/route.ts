import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, json, parseBody, requireUser } from "@/lib/api";
import { moveCard, ownedCard, serializeCard } from "@/lib/cards";
import { STAGES } from "@/lib/stages";

const Move = z.object({ stage: z.enum(STAGES), position: z.number().finite().optional() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const { id } = await params;
  const body = await parseBody(req, Move);
  if ("error" in body) return body.error;
  const card = await ownedCard(me.uid, id);
  if (!card) return fail("Card not found", 404);
  const updated = await moveCard(card, body.data.stage, "you", { position: body.data.position });
  return json(serializeCard(updated));
}
