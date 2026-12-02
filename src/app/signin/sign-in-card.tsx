"use client";

import { Github } from "lucide-react";
import { motion } from "motion/react";
import { signIn } from "next-auth/react";
import { BeamsBackground } from "@/components/beams-background";

const LANES = ["var(--s-backlog)", "var(--s-ready)", "var(--s-building)", "var(--s-review)", "var(--s-done)"];

export function SignInCard({ error }: { error?: string }) {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <BeamsBackground />
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm rounded-3xl border border-line-strong bg-ink-2/70 p-8 text-center backdrop-blur-2xl"
      >
        <div className="mx-auto mb-6 flex h-24 items-end justify-center gap-2">
          {LANES.map((c, i) => (
            <motion.span
              key={c}
              className="w-4 rounded-md"
              style={{ background: c, boxShadow: `0 0 20px ${c}` }}
              initial={{ height: 0 }}
              animate={{ height: [20, 70 - i * 8, 30 + i * 9, 20 + i * 12] }}
              transition={{ duration: 2.6, delay: 0.2 + i * 0.08, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
            />
          ))}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Progress Board</h1>
        <p className="mt-2 text-sm text-muted">Your features, built by Claude, moving through the pipeline.</p>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => signIn("github", { callbackUrl: "/" })}
          className="sheen mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-text px-4 py-3 text-sm font-semibold text-ink"
        >
          <Github className="size-4" /> Continue with GitHub
        </motion.button>
        {error && <p className="mt-4 text-xs text-danger">{error === "AccessDenied" ? "This GitHub account isn't allowed on this board." : "Sign-in failed. Try again."}</p>}
      </motion.div>
    </main>
  );
}
