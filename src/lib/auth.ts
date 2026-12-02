import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GitHubProvider from "next-auth/providers/github";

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
      const allowed = (process.env.ALLOWED_GITHUB_LOGIN ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const login = String((profile as { login?: string } | undefined)?.login ?? "").toLowerCase();
      return allowed.length > 0 && allowed.includes(login);
    },
    async jwt({ token, account, profile }) {
      if (account?.access_token) token.githubToken = account.access_token;
      if (profile) token.login = (profile as { login?: string }).login;
      return token;
    },
    async session({ session, token }) {
      if (session.user) (session.user as { login?: string }).login = token.login as string | undefined;
      return session;
    },
  },
};

export async function getSession() {
  return getServerSession(authOptions);
}
