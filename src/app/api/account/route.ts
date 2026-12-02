import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { fail, json, parseBody, requireUser } from "@/lib/api";
import { accountInfo, rotateSecret } from "@/lib/users";

export async function GET(req: NextRequest) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const user = await db.user.findUnique({ where: { id: me.uid } });
  if (!user) return fail("Account not found", 404);
  return json(accountInfo(user));
}

const Rotate = z.object({ rotate: z.enum(["mcp", "usage", "webhook"]) });

/** Regenerates one of the user's secrets and returns the new connection details. */
export async function POST(req: NextRequest) {
  const me = await requireUser(req);
  if ("error" in me) return me.error;
  const body = await parseBody(req, Rotate);
  if ("error" in body) return body.error;
  return json(accountInfo(await rotateSecret(me.uid, body.data.rotate)));
}
