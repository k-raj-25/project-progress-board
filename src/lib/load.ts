import { db } from "./db";
import { serializeCard } from "./cards";
import type { ProjectDetail, ProjectSummary } from "./types";
import type { Usage } from "@/components/usage-gauges";

export async function loadProjects(userId: string): Promise<ProjectSummary[]> {
  const projects = await db.project.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    include: { cards: { select: { stage: true } } },
  });
  return projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    repoFullName: p.repoFullName,
    cards: p.cards.length,
    building: p.cards.filter((c) => c.stage === "BUILDING").length,
  }));
}

export async function loadProject(userId: string, slug: string) {
  const p = await db.project.findUnique({
    where: { userId_slug: { userId, slug } },
    include: { cards: { orderBy: { position: "asc" } } },
  });
  if (!p) return null;
  const detail: ProjectDetail = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    repoFullName: p.repoFullName,
    baseBranch: p.baseBranch,
    routineId: p.routineId,
    hasRoutineToken: Boolean(p.routineToken),
  };
  return { project: detail, cards: p.cards.map(serializeCard) };
}

export async function loadUsage(userId: string): Promise<Usage> {
  const u = await db.usageReport.findUnique({ where: { userId } });
  if (!u) return null;
  return {
    fiveHourPct: u.fiveHourPct,
    fiveHourResetsAt: u.fiveHourResetsAt?.toISOString() ?? null,
    sevenDayPct: u.sevenDayPct,
    sevenDayResetsAt: u.sevenDayResetsAt?.toISOString() ?? null,
    reportedAt: u.reportedAt.toISOString(),
  };
}
