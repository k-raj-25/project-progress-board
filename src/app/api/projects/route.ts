import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { json, parseBody, requireUser } from "@/lib/api";
import { uniqueSlug } from "@/lib/cards";

export async function GET(req: NextRequest) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const projects = await db.project.findMany({
    where: { userId: me.uid },
    orderBy: { name: "asc" },
    include: { _count: { select: { cards: true } } },
  });
  return json(
    projects.map((p) => ({ id: p.id, slug: p.slug, name: p.name, repoFullName: p.repoFullName, cards: p._count.cards })),
  );
}

const Create = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(2000).optional(),
  repoFullName: z
    .string()
    .trim()
    .regex(/^[\w.-]+\/[\w.-]+$/, "use owner/name")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export async function POST(req: NextRequest) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const body = await parseBody(req, Create);
  if ("error" in body) return body.error;
  const { name, description, repoFullName } = body.data;
  const project = await db.project.create({
    data: {
      userId: me.uid,
      name,
      description: description ?? "",
      repoFullName: repoFullName ?? null,
      slug: await uniqueSlug(me.uid, name),
    },
  });
  return json({ id: project.id, slug: project.slug }, 201);
}
