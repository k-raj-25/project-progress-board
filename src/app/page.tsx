import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { connectInfo, loadProjects, loadUsage } from "@/lib/load";

export const dynamic = "force-dynamic";

export default async function Home() {
  const projects = await loadProjects();
  if (projects.length > 0) redirect(`/p/${projects[0].slug}`);
  const session = await getSession();
  const user = { login: (session?.user as { login?: string } | undefined)?.login ?? session?.user?.name ?? "you", image: session?.user?.image ?? null };
  return <Shell projects={projects} project={null} cards={[]} usage={await loadUsage()} connect={connectInfo()} user={user} />;
}
