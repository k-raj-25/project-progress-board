import { db } from "./db";
import { serializeCard } from "./cards";
import type { ProjectDetail, ProjectSummary } from "./types";
import type { Usage } from "@/components/usage-gauges";
import type { ConnectInfo } from "@/components/project-settings";

export async function loadProjects(): Promise<ProjectSummary[]> {
  const projects = await db.project.findMany({ orderBy: { name: "asc" }, include: { cards: { select: { stage: true } } } });
  return projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    repoFullName: p.repoFullName,
    cards: p.cards.length,
    building: p.cards.filter((c) => c.stage === "BUILDING").length,
  }));
}

export async function loadProject(slug: string) {
  const p = await db.project.findUnique({ where: { slug }, include: { cards: { orderBy: { position: "asc" } } } });
  if (!p) return null;
  const detail: ProjectDetail = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    repoFullName: p.repoFullName,
    routineId: p.routineId,
    hasRoutineToken: Boolean(p.routineToken),
  };
  return { project: detail, cards: p.cards.map(serializeCard) };
}

export async function loadUsage(): Promise<Usage> {
  const u = await db.usageReport.findUnique({ where: { id: "latest" } });
  if (!u) return null;
  return {
    fiveHourPct: u.fiveHourPct,
    fiveHourResetsAt: u.fiveHourResetsAt?.toISOString() ?? null,
    sevenDayPct: u.sevenDayPct,
    sevenDayResetsAt: u.sevenDayResetsAt?.toISOString() ?? null,
    reportedAt: u.reportedAt.toISOString(),
  };
}

export function connectInfo(): ConnectInfo {
  const base = (process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");
  return {
    mcpUrl: process.env.MCP_TOKEN ? `${base}/api/mcp/${process.env.MCP_TOKEN}` : null,
    webhookUrl: `${base}/api/github/webhook`,
    usageUrl: `${base}/api/usage`,
  };
}
