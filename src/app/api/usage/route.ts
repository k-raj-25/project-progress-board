import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { fail, json, requireUser } from "@/lib/api";
import { userByUsageToken } from "@/lib/users";

type Window = { used_percentage?: number; resets_at?: number } | undefined;
type Payload = { rate_limits?: { five_hour?: Window; seven_day?: Window }; five_hour?: Window; seven_day?: Window };

const toDate = (s?: number) => (typeof s === "number" && Number.isFinite(s) ? new Date(s * 1000) : null);
const pct = (w: Window) => (typeof w?.used_percentage === "number" ? Math.max(0, Math.min(100, w.used_percentage)) : null);

/**
 * Called by scripts/statusline-usage.sh with the user's own usage token and
 * Claude Code's `rate_limits`. Windows missing from a report keep their last value.
 */
export async function POST(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const user = await userByUsageToken(header.startsWith("Bearer ") ? header.slice(7).trim() : "");
  if (!user) return fail("Unauthorized", 401);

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
  await db.usageReport.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  return json({ ok: true });
}

export async function GET(req: NextRequest) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const u = await db.usageReport.findUnique({ where: { userId: me.uid } });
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
