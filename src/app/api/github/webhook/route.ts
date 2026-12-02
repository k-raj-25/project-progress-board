import { createHmac } from "node:crypto";
import { db } from "@/lib/db";
import { fail, json } from "@/lib/api";
import { safeEqual } from "@/lib/crypto";
import { moveCard } from "@/lib/cards";
import { cardKey, findCardNumber } from "@/lib/stages";

type PullRequestEvent = {
  action: string;
  pull_request: {
    title: string;
    body: string | null;
    html_url: string;
    merged: boolean;
    draft: boolean;
    head: { ref: string };
  };
  repository: { full_name: string };
};

/**
 * Safety net for when Claude doesn't report back itself: a PR mentioning a
 * card key (PPB-42) in its title, body or branch moves the card to In review,
 * and merging it moves the card to Done.
 */
export async function POST(req: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) return fail("Webhook secret not configured", 500);
  const raw = await req.text();
  const sig = req.headers.get("x-hub-signature-256") ?? "";
  const expected = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  if (!safeEqual(sig, expected)) return fail("Bad signature", 401);

  const event = req.headers.get("x-github-event");
  if (event === "ping") return json({ ok: true });
  if (event !== "pull_request") return json({ ignored: event });

  const payload = JSON.parse(raw) as PullRequestEvent;
  const pr = payload.pull_request;
  const number =
    findCardNumber(pr.title) ?? findCardNumber(pr.head.ref) ?? findCardNumber(pr.body);
  if (number === null) return json({ ignored: "no card key" });

  const card = await db.card.findUnique({ where: { number }, include: { project: true } });
  if (!card) return json({ ignored: `no card ${cardKey(number)}` });
  if (card.project.repoFullName && card.project.repoFullName.toLowerCase() !== payload.repository.full_name.toLowerCase()) {
    return json({ ignored: "repo does not match project" });
  }

  const link = `PR ${pr.html_url}`;
  if (["opened", "reopened", "ready_for_review"].includes(payload.action) && !pr.draft) {
    if (card.stage !== "DONE" && card.stage !== "IN_REVIEW") {
      await moveCard(card, "IN_REVIEW", "github", { note: `${link} opened`, extra: { prUrl: pr.html_url } });
    } else if (!card.prUrl) {
      await db.card.update({ where: { id: card.id }, data: { prUrl: pr.html_url } });
    }
  } else if (payload.action === "closed" && pr.merged) {
    await moveCard(card, "DONE", "github", { note: `${link} merged`, extra: { prUrl: pr.html_url } });
  } else if (payload.action === "closed" && card.stage === "IN_REVIEW") {
    await moveCard(card, "READY", "github", { note: `${link} closed without merging` });
  }
  return json({ ok: true, card: cardKey(number) });
}
