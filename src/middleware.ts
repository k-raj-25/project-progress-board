import { withAuth } from "next-auth/middleware";

export default withAuth({ pages: { signIn: "/signin" } });

// Everything is behind GitHub login except sign-in, NextAuth itself, and the
// machine endpoints, which check their own bearer token or signature.
export const config = {
  matcher: [
    "/((?!signin|\\.well-known|api/auth|api/mcp|api/usage|api/github/webhook|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|brand/).*)",
  ],
};
