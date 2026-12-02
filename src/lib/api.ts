import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import type { ZodSchema } from "zod";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** Returns the signed-in user's JWT (with GitHub token), or null. */
export async function userToken(req: NextRequest) {
  return getToken({ req, secret: process.env.NEXTAUTH_SECRET });
}

export async function parseBody<T>(req: Request, schema: ZodSchema<T>): Promise<{ data: T } | { error: Response }> {
  const raw = await req.json().catch(() => null);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    return { error: fail(msg, 400) };
  }
  return { data: parsed.data };
}

/**
 * The signed-in user's id, or a 401 response. Every board API route goes
 * through this so one user can never touch another user's data.
 */
export async function requireUser(req: NextRequest): Promise<{ uid: string } | { error: Response }> {
  const token = await userToken(req);
  if (!token?.uid) return { error: fail("Sign in first", 401) };
  return { uid: token.uid };
}

export function boardUrl(req: Request): string {
  return process.env.NEXTAUTH_URL ?? new URL(req.url).origin;
}
