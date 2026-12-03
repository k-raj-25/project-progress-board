/**
 * A small stateless MCP server (Streamable HTTP, JSON responses) so Claude can
 * read and move cards from claude.ai, Claude Code, or a routine's session.
 */
import { db } from "./db";
import { createCard, findCard, findProject, logActivity, moveCard, serializeCard } from "./cards";
import { startBuild } from "./build";
import { STAGES, STAGE_LABEL, cardKey, parseStage } from "./stages";

type JsonRpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };
type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

const SERVER_INFO = { name: "progress-board", title: "Progress Board", version: "0.1.0" };
const SUPPORTED = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const stageList = STAGES.join(", ");
const str = (description: string) => ({ type: "string", description });

const TOOLS = [
  {
    name: "list_projects",
    description: "List all projects on the progress board with card counts per stage.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_cards",
    description: "List feature cards in a project, optionally filtered to one stage.",
    inputSchema: {
      type: "object",
      properties: { project: str("Project name, slug, id or owner/repo"), stage: str(`One of ${stageList}`) },
      required: ["project"],
    },
  },
  {
    name: "get_card",
    description: "Get one card's full details and recent activity.",
    inputSchema: { type: "object", properties: { card: str("Card key like PPB-42, or its id") }, required: ["card"] },
  },
  {
    name: "create_card",
    description: "Create a feature card in a project (defaults to Backlog).",
    inputSchema: {
      type: "object",
      properties: {
        project: str("Project name, slug, id or owner/repo"),
        title: str("Short feature title"),
        description: str("What to build"),
        acceptance: str("Acceptance criteria, one per line"),
        stage: str(`One of ${stageList}`),
      },
      required: ["project", "title"],
    },
  },
  {
    name: "update_card",
    description: "Edit a card's title, description or acceptance criteria.",
    inputSchema: {
      type: "object",
      properties: { card: str("Card key like PPB-42"), title: str("New title"), description: str("New description"), acceptance: str("New acceptance criteria") },
      required: ["card"],
    },
  },
  {
    name: "move_card",
    description: `Move a card to another pipeline stage (${stageList}). Add a note saying why.`,
    inputSchema: {
      type: "object",
      properties: {
        card: str("Card key like PPB-42"),
        stage: str(`One of ${stageList}`),
        note: str("Why it moved, e.g. 'PR #12 opened'"),
        pr_url: str("Link to the pull request, when there is one"),
      },
      required: ["card", "stage"],
    },
  },
  {
    name: "comment_on_card",
    description: "Add a progress note to a card's activity log.",
    inputSchema: { type: "object", properties: { card: str("Card key like PPB-42"), message: str("The note") }, required: ["card", "message"] },
  },
  {
    name: "start_build",
    description: "Start a Claude Code cloud session that builds this card, using the project's routine. Moves the card to Building.",
    inputSchema: { type: "object", properties: { card: str("Card key like PPB-42") }, required: ["card"] },
  },
];

/** First GitHub pull request link in a piece of text, so the card can show it. */
const findPrUrl = (text?: string) => text?.match(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/)?.[0];

const ok = (data: unknown): ToolResult => ({ content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] });
const err = (message: string): ToolResult => ({ content: [{ type: "text", text: message }], isError: true });

async function callTool(userId: string, name: string, a: Record<string, unknown>, boardUrl: string): Promise<ToolResult> {
  const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : undefined);

  const needProject = async () => {
    const p = s("project") ? await findProject(userId, s("project")!) : null;
    if (!p) throw new Error(`No project matches "${s("project") ?? ""}". Call list_projects to see names.`);
    return p;
  };
  const needCard = async () => {
    const c = s("card") ? await findCard(userId, s("card")!) : null;
    if (!c) throw new Error(`No card matches "${s("card") ?? ""}".`);
    return c;
  };
  const needStage = () => {
    const st = parseStage(a.stage);
    if (!st) throw new Error(`Unknown stage "${String(a.stage)}". Use one of ${stageList}.`);
    return st;
  };

  switch (name) {
    case "list_projects": {
      const projects = await db.project.findMany({ where: { userId }, orderBy: { name: "asc" }, include: { cards: { select: { stage: true } } } });
      return ok(
        projects.map((p) => ({
          name: p.name,
          slug: p.slug,
          repo: p.repoFullName,
          canBuild: Boolean(p.routineId && p.routineToken),
          cards: Object.fromEntries(STAGES.map((st) => [STAGE_LABEL[st], p.cards.filter((c) => c.stage === st).length])),
        })),
      );
    }
    case "list_cards": {
      const project = await needProject();
      const stage = a.stage === undefined ? undefined : needStage();
      const cards = await db.card.findMany({ where: { projectId: project.id, stage }, orderBy: [{ stage: "asc" }, { position: "asc" }] });
      return ok(cards.map((c) => ({ key: cardKey(c.number), title: c.title, stage: c.stage, prUrl: c.prUrl })));
    }
    case "get_card": {
      const card = await needCard();
      const activity = await db.activity.findMany({ where: { cardId: card.id }, orderBy: { createdAt: "desc" }, take: 20 });
      return ok({ ...serializeCard(card), activity: activity.map((x) => `${x.createdAt.toISOString()} ${x.actor}: ${x.message}`) });
    }
    case "create_card": {
      const project = await needProject();
      if (!s("title")?.trim()) throw new Error("title is required");
      const card = await createCard(
        project.id,
        { title: s("title")!, description: s("description"), acceptance: s("acceptance"), stage: a.stage === undefined ? undefined : needStage() },
        "claude",
      );
      return ok(`Created ${cardKey(card.number)} "${card.title}" in ${STAGE_LABEL[card.stage]}.`);
    }
    case "update_card": {
      const card = await needCard();
      const data = { title: s("title")?.trim() || undefined, description: s("description"), acceptance: s("acceptance") };
      await db.card.update({ where: { id: card.id }, data });
      await logActivity(card.id, "claude", "Edited details");
      return ok(`Updated ${cardKey(card.number)}.`);
    }
    case "move_card": {
      const card = await needCard();
      const stage = needStage();
      const prUrl = s("pr_url") ?? findPrUrl(s("note"));
      await moveCard(card, stage, "claude", { note: s("note"), extra: prUrl ? { prUrl } : undefined });
      return ok(`${cardKey(card.number)} is now in ${STAGE_LABEL[stage]}.`);
    }
    case "comment_on_card": {
      const card = await needCard();
      if (!s("message")?.trim()) throw new Error("message is required");
      await logActivity(card.id, "claude", s("message")!.trim().slice(0, 4000));
      const prUrl = findPrUrl(s("message"));
      if (prUrl && !card.prUrl) await db.card.update({ where: { id: card.id }, data: { prUrl } });
      return ok(`Noted on ${cardKey(card.number)}.`);
    }
    case "start_build": {
      const card = await needCard();
      const updated = await startBuild(userId, card.id, boardUrl);
      return ok(`Started building ${cardKey(card.number)}. Session: ${updated.sessionUrl ?? "(no url returned)"}`);
    }
    default:
      throw new Error(`Unknown tool ${name}`);
  }
}

async function handleOne(msg: JsonRpc, userId: string, boardUrl: string): Promise<object | null> {
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id: msg.id ?? null, result });
  const error = (code: number, message: string) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
  const isNotification = msg.id === undefined || msg.id === null;

  switch (msg.method) {
    case "initialize": {
      const requested = String(msg.params?.protocolVersion ?? "");
      return reply({
        protocolVersion: SUPPORTED.includes(requested) ? requested : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions:
          "Progress board for feature cards. Cards have keys like PPB-42 and move through BACKLOG → READY → BUILDING → IN_REVIEW → DONE. When you finish work on a card, move it and leave a note.",
      });
    }
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        return reply(await callTool(userId, name, args, boardUrl));
      } catch (e) {
        return reply(err(e instanceof Error ? e.message : String(e)));
      }
    }
    default:
      if (isNotification) return null;
      return error(-32601, `Method not found: ${msg.method}`);
  }
}

/** Handles one MCP request on behalf of `userId`; every tool only sees that user's data. */
/** In development, print each MCP exchange so connector problems are visible in the `npm run dev` terminal. */
function debugLog(req: Request, batch: JsonRpc[], results: unknown[]) {
  if (process.env.NODE_ENV === "production" && !process.env.MCP_DEBUG) return;
  const h = (k: string) => req.headers.get(k) ?? "-";
  const msgs = batch.map((m) => `${m.method}#${m.id ?? "notif"}${m.method === "initialize" ? ` v=${String(m.params?.protocolVersion)}` : ""}`).join(", ");
  console.log(`[mcp] ${msgs} | accept=${h("accept")} | proto=${h("mcp-protocol-version")} | session=${h("mcp-session-id")} | ua=${h("user-agent")}`);
  console.log(`[mcp] reply ${results.length ? JSON.stringify(results).slice(0, 300) : "202 (no body)"}`);
}

export async function handleMcp(req: Request, userId: string, boardUrl: string): Promise<Response> {
  if (req.method !== "POST") console.log(`[mcp] ${req.method} accept=${req.headers.get("accept") ?? "-"} ua=${req.headers.get("user-agent") ?? "-"}`);
  if (req.method === "GET") return new Response("This MCP server does not stream; use POST.", { status: 405, headers: { allow: "POST" } });
  if (req.method === "DELETE") return new Response(null, { status: 204 });

  const body = (await req.json().catch(() => null)) as JsonRpc | JsonRpc[] | null;
  if (!body) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });

  const batch = Array.isArray(body) ? body : [body];
  const results = (await Promise.all(batch.map((m) => handleOne(m, userId, boardUrl)))).filter(Boolean);
  debugLog(req, batch, results);
  if (results.length === 0) return new Response(null, { status: 202 });
  // Stateless server, but some clients expect a session id after initialize. Any value works on later calls.
  const isInit = batch.some((m) => m.method === "initialize");
  const headers = isInit ? { "mcp-session-id": crypto.randomUUID() } : undefined;
  return Response.json(Array.isArray(body) ? results : results[0], { headers });
}
