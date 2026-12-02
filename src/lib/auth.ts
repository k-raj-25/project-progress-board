import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { redirect } from "next/navigation";
import { db } from "./db";
import { upsertGithubUser } from "./users";

type GithubProfile = { id?: number | string; login?: string; name?: string | null; avatar_url?: string | null };

/** Optional allowlist. Empty means anyone with a GitHub account can sign up. */
function allowed(login: string) {
  const list = (process.env.ALLOWED_GITHUB_LOGINS ?? process.env.ALLOWED_GITHUB_LOGIN ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.length === 0 || list.includes(login.toLowerCase());
}

export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
      // `repo` lets the board list your private repos when importing projects.
      authorization: { params: { scope: "read:user repo" } },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async signIn({ profile }) {
      const p = profile as GithubProfile | undefined;
      return Boolean(p?.id && p.login && allowed(p.login));
    },
    async jwt({ token, account, profile }) {
      if (account && profile) {
        const p = profile as GithubProfile;
        const user = await upsertGithubUser({ githubId: String(p.id), login: p.login!, name: p.name, image: p.avatar_url });
        token.uid = user.id;
        token.login = user.login;
        token.githubToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) Object.assign(session.user, { id: token.uid, login: token.login });
      return session;
    },
  },
};

export async function getSession() {
  return getServerSession(authOptions);
}

/** For server pages: the signed-in user's row, or a redirect to sign-in. */
export async function requirePageUser() {
  const session = await getSession();
  const id = (session?.user as { id?: string } | undefined)?.id;
  const user = id ? await db.user.findUnique({ where: { id } }) : null;
  if (!user) redirect("/signin");
  return user;
}
