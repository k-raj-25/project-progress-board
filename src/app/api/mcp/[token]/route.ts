import { boardUrl } from "@/lib/api";
import { safeEqual } from "@/lib/crypto";
import { handleMcp } from "@/lib/mcp";

// claude.ai custom connectors can't send a custom header, so the token can go
// in the path instead: https://<host>/api/mcp/<MCP_TOKEN>
async function handler(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const expected = process.env.MCP_TOKEN;
  if (!expected || !safeEqual(token, expected)) return new Response("Not found", { status: 404 });
  return handleMcp(req, boardUrl(req));
}
export { handler as GET, handler as POST, handler as DELETE };
