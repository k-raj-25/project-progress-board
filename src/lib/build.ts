import { db } from "./db";
import { logActivity, moveCard } from "./cards";
import { buildBrief, fireRoutine, RoutineError } from "./routines";

// The Routines API has no idempotency key, so a second click right after a
// build starts would open a duplicate session. Block re-fires for this long.
const REFIRE_GUARD_MS = 2 * 60 * 1000;

/** Fires the project's routine for a card and moves the card to Building. */
export async function startBuild(cardId: string, boardUrl: string, force = false) {
  const card = await db.card.findUnique({ where: { id: cardId }, include: { project: true } });
  if (!card) throw new RoutineError("Card not found", 404);

  if (!force && card.buildStartedAt && Date.now() - card.buildStartedAt.getTime() < REFIRE_GUARD_MS) {
    throw new RoutineError("A build for this card started less than two minutes ago.", 409);
  }

  // Claim the card first so two parallel clicks can't both fire.
  const claimed = await db.card.updateMany({
    where: { id: card.id, buildStartedAt: card.buildStartedAt },
    data: { buildStartedAt: new Date() },
  });
  if (claimed.count === 0) throw new RoutineError("A build for this card was just started.", 409);

  try {
    const { sessionUrl } = await fireRoutine(card.project, buildBrief(card.project, card, boardUrl));
    return await moveCard(card, "BUILDING", "board", {
      note: "Claude started building",
      extra: { sessionUrl, buildStartedAt: new Date() },
    });
  } catch (e) {
    await db.card.update({ where: { id: card.id }, data: { buildStartedAt: card.buildStartedAt } });
    const message = e instanceof Error ? e.message : "Could not start the build";
    await logActivity(card.id, "board", `Build failed to start: ${message}`);
    throw e instanceof RoutineError ? e : new RoutineError(message, 500);
  }
}
