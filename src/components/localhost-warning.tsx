"use client";

import { TriangleAlert } from "lucide-react";
import { CopyBox } from "./copy-box";

/** True when the board's public URL points at this computer, so claude.ai and GitHub can't reach it. */
export function isLocalUrl(url: string) {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "0.0.0.0" || host === "::1" || host.startsWith("127.") || host.endsWith(".local");
  } catch {
    return true;
  }
}

export function LocalhostWarning({ url }: { url: string }) {
  if (!isLocalUrl(url)) return null;
  return (
    <div className="mb-5 rounded-xl border border-s-building/40 bg-s-building/10 p-4 text-xs leading-relaxed text-text">
      <p className="flex items-center gap-2 text-sm font-semibold text-s-building">
        <TriangleAlert className="size-4" /> Your board is running on localhost
      </p>
      <p className="mt-1.5 text-muted">
        claude.ai and GitHub run on the internet, so they can&apos;t open <span className="font-mono">localhost</span> links. The connector, the Build button&apos;s
        updates and the GitHub webhook won&apos;t work until the board has a public URL. Pick one:
      </p>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-muted">
        <li>
          <span className="text-text">Quick test:</span> open a second terminal and run the command below. Copy the{" "}
          <span className="font-mono">https://….trycloudflare.com</span> address it prints.
        </li>
      </ol>
      <div className="mt-2 pl-5">
        <CopyBox value="npx cloudflared tunnel --url http://localhost:3000" />
      </div>
      <ol start={2} className="mt-2 list-decimal space-y-1.5 pl-5 text-muted">
        <li>
          Set <span className="font-mono">NEXTAUTH_URL</span> in <span className="font-mono">.env</span> to that address, change your GitHub OAuth app&apos;s
          callback URL to <span className="font-mono">&lt;that address&gt;/api/auth/callback/github</span>, restart <span className="font-mono">npm run dev</span>, and
          open the board through the new address. The links on this page then update.
        </li>
        <li>
          <span className="text-text">To keep it running:</span> deploy to Vercel (see the README). A quick tunnel gets a new address every time you start it.
        </li>
      </ol>
    </div>
  );
}
