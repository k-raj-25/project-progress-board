import type { Card, Prisma } from "@prisma/client";
import { db } from "./db";
import { STAGE_LABEL, type StageName, cardKey } from "./stages";
import type { CardDTO } from "./types";

export type Actor = "you" | "claude" | "github" | "board";

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "project"
  );
}

export async function uniqueSlug(userId: string, name: string): Promise<string> {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await db.project.findUnique({ where: { userId_slug: { userId, slug } } }); i++) slug = `${base}-${i}`;
  return slug;
}

/** One of this user's projects by id, slug, name (case-insensitive) or "owner/repo". */
export async function findProject(userId: string, ref: string) {
  const r = ref.trim();
  return db.project.findFirst({
    where: {
      userId,
      OR: [
        { id: r },
        { slug: r.toLowerCase() },
        { name: { equals: r, mode: "insensitive" } },
        { repoFullName: { equals: r, mode: "insensitive" } },
      ],
    },
  });
}

/** One of this user's cards by id, "PPB-42" or "42". */
export async function findCard(userId: string, ref: string) {
  const r = ref.trim();
  const m = /^(?:[a-z]+-)?(\d+)$/i.exec(r);
  const where = m ? { number: Number(m[1]) } : { id: r };
  return db.card.findFirst({ where: { ...where, project: { userId } } });
}

/** One of this user's cards by id, with its project. */
export async function ownedCard(userId: string, id: string) {
  return db.card.findFirst({ where: { id, project: { userId } }, include: { project: true } });
}

/** One of this user's projects by id. */
export async function ownedProject(userId: string, id: string) {
  return db.project.findFirst({ where: { id, userId } });
}

async function endPosition(projectId: string, stage: StageName): Promise<number> {
  const last = await db.card.findFirst({
    where: { projectId, stage },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  return (last?.position ?? 0) + 1024;
}

export async function logActivity(cardId: string, actor: Actor, message: string) {
  return db.activity.create({ data: { cardId, actor, message } });
}

export async function createCard(
  projectId: string,
  input: { title: string; description?: string; acceptance?: string; stage?: StageName },
  actor: Actor,
) {
  const stage = input.stage ?? "BACKLOG";
  const card = await db.card.create({
    data: {
      projectId,
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      acceptance: input.acceptance?.trim() ?? "",
      stage,
      position: await endPosition(projectId, stage),
    },
  });
  await logActivity(card.id, actor, `Created in ${STAGE_LABEL[stage]}`);
  return card;
}

/**
 * Moves a card. Without a position it goes to the end of the target column.
 * Logs a line only when the stage actually changes.
 */
export async function moveCard(
  card: Card,
  stage: StageName,
  actor: Actor,
  opts: { position?: number; note?: string; extra?: Prisma.CardUpdateInput } = {},
) {
  const position = opts.position ?? (card.stage === stage ? card.position : await endPosition(card.projectId, stage));
  const updated = await db.card.update({
    where: { id: card.id },
    data: { stage, position, ...opts.extra },
  });
  if (card.stage !== stage || opts.note) {
    const moved = card.stage !== stage ? `Moved ${STAGE_LABEL[card.stage]} → ${STAGE_LABEL[stage]}` : "";
    await logActivity(card.id, actor, [moved, opts.note].filter(Boolean).join(". "));
  }
  return updated;
}

export function serializeCard(c: Card): CardDTO {
  return {
    key: cardKey(c.number),
    id: c.id,
    number: c.number,
    title: c.title,
    description: c.description,
    acceptance: c.acceptance,
    stage: c.stage,
    position: c.position,
    sessionUrl: c.sessionUrl,
    prUrl: c.prUrl,
    baseBranch: c.baseBranch,
    buildStartedAt: c.buildStartedAt?.toISOString() ?? null,
    updatedAt: c.updatedAt.toISOString(),
  };
}
