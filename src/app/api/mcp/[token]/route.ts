import { boardUrl } from "@/lib/api";
import { handleMcp } from "@/lib/mcp";
import { userByMcpToken } from "@/lib/users";

// claude.ai custom connectors can't send a custom header, so each user's token
// goes in the path instead: https://<host>/api/mcp/<token>
async function handler(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await userByMcpToken(token);
  if (!user) return new Response("Not found", { status: 404 });
  return handleMcp(req, user.id, boardUrl(req));
}
export { handler as GET, handler as POST, handler as DELETE };
