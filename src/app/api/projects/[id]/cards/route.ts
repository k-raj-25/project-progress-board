import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody } from "@/lib/api";
import { createCard, serializeCard } from "@/lib/cards";
import { STAGES } from "@/lib/stages";

const Create = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(20_000).optional(),
  acceptance: z.string().max(20_000).optional(),
  stage: z.enum(STAGES).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await db.project.findUnique({ where: { id } });
  if (!project) return fail("Project not found", 404);
  const body = await parseBody(req, Create);
  if ("error" in body) return body.error;
  const card = await createCard(project.id, body.data, "you");
  return json(serializeCard(card), 201);
}
