import { z } from "zod";

/**
 * A git branch name we are willing to pass to Claude as a PR base. Stricter
 * than git itself: no spaces, no "..", no leading/trailing slash or dot.
 */
export const branchName = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^(?![./-])(?!.*\.\.)(?!.*\/\/)(?!.*[./]$)(?!.*\.lock$)[\w./-]+$/, "not a valid branch name");
