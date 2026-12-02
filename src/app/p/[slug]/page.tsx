import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/auth";
import { loadProject, loadProjects, loadUsage } from "@/lib/load";
import { accountInfo } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requirePageUser();
  const [data, projects, usage] = await Promise.all([loadProject(user.id, slug), loadProjects(user.id), loadUsage(user.id)]);
  if (!data) notFound();
  return (
    <Shell
      projects={projects}
      project={data.project}
      cards={data.cards}
      usage={usage}
      account={accountInfo(user)}
      user={{ login: user.login, image: user.image }}
    />
  );
}
