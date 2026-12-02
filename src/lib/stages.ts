export const STAGES = ["BACKLOG", "READY", "BUILDING", "IN_REVIEW", "DONE"] as const;
export type StageName = (typeof STAGES)[number];

export const STAGE_LABEL: Record<StageName, string> = {
  BACKLOG: "Backlog",
  READY: "Ready",
  BUILDING: "Building",
  IN_REVIEW: "In review",
  DONE: "Done",
};

export function isStage(value: unknown): value is StageName {
  return typeof value === "string" && (STAGES as readonly string[]).includes(value);
}

/** Accepts "IN_REVIEW", "in review", "In-Review", "review" etc. */
export function parseStage(value: unknown): StageName | null {
  if (typeof value !== "string") return null;
  const norm = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (isStage(norm)) return norm;
  if (norm === "REVIEW") return "IN_REVIEW";
  if (norm === "TODO" || norm === "TO_DO") return "READY";
  if (norm === "IN_PROGRESS" || norm === "DOING") return "BUILDING";
  return null;
}

export const CARD_PREFIX = "PPB";
export const cardKey = (n: number) => `${CARD_PREFIX}-${n}`;

/** Finds the first card key like PPB-42 in a string. */
export function findCardNumber(text: string | null | undefined): number | null {
  if (!text) return null;
  const m = new RegExp(`\\b${CARD_PREFIX}-(\\d+)\\b`, "i").exec(text);
  return m ? Number(m[1]) : null;
}
