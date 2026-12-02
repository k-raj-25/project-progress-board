import { boardUrl } from "@/lib/api";
import { bearerMatches } from "@/lib/crypto";
import { handleMcp } from "@/lib/mcp";

// For Claude Code and other clients that can send headers:
//   claude mcp add --transport http progress-board https://<host>/api/mcp --header "Authorization: Bearer $MCP_TOKEN"
async function handler(req: Request) {
  if (!bearerMatches(req, "MCP_TOKEN")) return new Response("Unauthorized", { status: 401, headers: { "www-authenticate": "Bearer" } });
  return handleMcp(req, boardUrl(req));
}
export { handler as GET, handler as POST, handler as DELETE };
