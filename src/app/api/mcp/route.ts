import { boardUrl } from "@/lib/api";
import { handleMcp } from "@/lib/mcp";
import { userByMcpToken } from "@/lib/users";

// For Claude Code and other clients that can send headers:
//   claude mcp add --transport http progress-board https://<host>/api/mcp --header "Authorization: Bearer <your connector token>"
async function handler(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const user = await userByMcpToken(header.startsWith("Bearer ") ? header.slice(7).trim() : "");
  if (!user) return new Response("Unauthorized", { status: 401, headers: { "www-authenticate": "Bearer" } });
  return handleMcp(req, user.id, boardUrl(req));
}
export { handler as GET, handler as POST, handler as DELETE };
