import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { connectInfo, loadProject, loadProjects, loadUsage } from "@/lib/load";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, projects, usage, session] = await Promise.all([loadProject(slug), loadProjects(), loadUsage(), getSession()]);
  if (!data) notFound();
  const user = { login: (session?.user as { login?: string } | undefined)?.login ?? session?.user?.name ?? "you", image: session?.user?.image ?? null };
  return <Shell projects={projects} project={data.project} cards={data.cards} usage={usage} connect={connectInfo()} user={user} />;
}
