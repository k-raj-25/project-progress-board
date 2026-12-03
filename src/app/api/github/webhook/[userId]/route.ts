import { createHmac } from "node:crypto";
import { db } from "@/lib/db";
import { fail, json } from "@/lib/api";
import { safeEqual } from "@/lib/crypto";
import { moveCard } from "@/lib/cards";
import { cardKey, findCardNumber } from "@/lib/stages";
import { webhookSecret } from "@/lib/users";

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
 * Safety net for when Claude doesn't report back itself. Each user gets their
 * own webhook URL and secret. A PR mentioning one of their card keys (PPB-42)
 * in its title, branch or body moves the card to In review, and merging it
 * moves it to Done.
 */
export async function POST(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return fail("Unknown webhook", 404);

  const raw = await req.text();
  const sig = req.headers.get("x-hub-signature-256") ?? "";
  const expected = "sha256=" + createHmac("sha256", webhookSecret(user)).update(raw).digest("hex");
  if (!safeEqual(sig, expected)) return fail("Bad signature", 401);

  const event = req.headers.get("x-github-event");
  if (event === "ping") return json({ ok: true });
  if (event !== "pull_request") return json({ ignored: event });

  // GitHub's default content type is form-encoded (payload=<json>); accept both.
  const isForm = (req.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded");
  let payload: PullRequestEvent;
  try {
    payload = JSON.parse(isForm ? (new URLSearchParams(raw).get("payload") ?? "") : raw) as PullRequestEvent;
  } catch {
    return fail("Body is not a GitHub pull_request payload", 400);
  }
  const pr = payload.pull_request;
  const number = findCardNumber(pr.title) ?? findCardNumber(pr.head.ref) ?? findCardNumber(pr.body);
  if (number === null) return json({ ignored: "no card key" });

  const card = await db.card.findFirst({ where: { number, project: { userId } }, include: { project: true } });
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
