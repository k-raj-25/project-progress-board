import { createHash, randomBytes } from "node:crypto";
import type { User } from "@prisma/client";
import { db } from "./db";
import { decrypt, encrypt } from "./crypto";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = (prefix: string) => `${prefix}_${randomBytes(24).toString("base64url")}`;

function freshSecrets() {
  const mcp = newToken("pbm");
  const usage = newToken("pbu");
  return {
    mcpTokenHash: hash(mcp),
    mcpTokenEnc: encrypt(mcp),
    usageTokenHash: hash(usage),
    usageTokenEnc: encrypt(usage),
    webhookSecretEnc: encrypt(randomBytes(24).toString("hex")),
  };
}

/** Creates the user on first sign-in, or refreshes their GitHub profile. */
export async function upsertGithubUser(p: { githubId: string; login: string; name?: string | null; image?: string | null }) {
  return db.user.upsert({
    where: { githubId: p.githubId },
    update: { login: p.login, name: p.name ?? null, image: p.image ?? null },
    create: { githubId: p.githubId, login: p.login, name: p.name ?? null, image: p.image ?? null, ...freshSecrets() },
  });
}

export async function userByMcpToken(token: string) {
  return token ? db.user.findUnique({ where: { mcpTokenHash: hash(token) } }) : null;
}

export async function userByUsageToken(token: string) {
  return token ? db.user.findUnique({ where: { usageTokenHash: hash(token) } }) : null;
}

export function webhookSecret(user: User) {
  return decrypt(user.webhookSecretEnc);
}

export type Secret = "mcp" | "usage" | "webhook";

/** Replaces one secret. The old value stops working immediately. */
export async function rotateSecret(userId: string, which: Secret) {
  const s = freshSecrets();
  const data =
    which === "mcp"
      ? { mcpTokenHash: s.mcpTokenHash, mcpTokenEnc: s.mcpTokenEnc }
      : which === "usage"
        ? { usageTokenHash: s.usageTokenHash, usageTokenEnc: s.usageTokenEnc }
        : { webhookSecretEnc: s.webhookSecretEnc };
  return db.user.update({ where: { id: userId }, data });
}

export function baseUrl() {
  return (process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");
}

/** Everything the account page needs to connect Claude and GitHub. */
export function accountInfo(user: User) {
  const base = baseUrl();
  const mcp = decrypt(user.mcpTokenEnc);
  return {
    mcpUrl: `${base}/api/mcp/${mcp}`,
    mcpEndpoint: `${base}/api/mcp`,
    mcpToken: mcp,
    usageUrl: `${base}/api/usage`,
    usageToken: decrypt(user.usageTokenEnc),
    webhookUrl: `${base}/api/github/webhook/${user.id}`,
    webhookSecret: webhookSecret(user),
  };
}
export type AccountInfo = ReturnType<typeof accountInfo>;
