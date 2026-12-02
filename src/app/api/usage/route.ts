import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { fail, json, userToken } from "@/lib/api";
import { bearerMatches } from "@/lib/crypto";

type Window = { used_percentage?: number; resets_at?: number } | undefined;
type Payload = { rate_limits?: { five_hour?: Window; seven_day?: Window }; five_hour?: Window; seven_day?: Window };

const toDate = (s?: number) => (typeof s === "number" && Number.isFinite(s) ? new Date(s * 1000) : null);
const pct = (w: Window) => (typeof w?.used_percentage === "number" ? Math.max(0, Math.min(100, w.used_percentage)) : null);

/**
 * Called by scripts/statusline-usage.sh with Claude Code's status-line JSON (or
 * just its `rate_limits` object). Windows missing from a report keep their last value.
 */
export async function POST(req: Request) {
  if (!bearerMatches(req, "USAGE_TOKEN")) return fail("Unauthorized", 401);
  const body = (await req.json().catch(() => null)) as Payload | null;
  const limits = body?.rate_limits ?? body;
  if (!limits || (!limits.five_hour && !limits.seven_day)) return fail("No rate_limits in body", 400);

  const data: Record<string, unknown> = { reportedAt: new Date() };
  if (limits.five_hour) {
    data.fiveHourPct = pct(limits.five_hour);
    data.fiveHourResetsAt = toDate(limits.five_hour.resets_at);
  }
  if (limits.seven_day) {
    data.sevenDayPct = pct(limits.seven_day);
    data.sevenDayResetsAt = toDate(limits.seven_day.resets_at);
  }
  await db.usageReport.upsert({ where: { id: "latest" }, create: { id: "latest", ...data }, update: data });
  return json({ ok: true });
}

export async function GET(req: NextRequest) {
  if (!(await userToken(req))) return fail("Unauthorized", 401);
  const u = await db.usageReport.findUnique({ where: { id: "latest" } });
  return json(
    u && {
      fiveHourPct: u.fiveHourPct,
      fiveHourResetsAt: u.fiveHourResetsAt?.toISOString() ?? null,
      sevenDayPct: u.sevenDayPct,
      sevenDayResetsAt: u.sevenDayResetsAt?.toISOString() ?? null,
      reportedAt: u.reportedAt.toISOString(),
    },
  );
}
