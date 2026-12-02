import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/auth";
import { loadProjects, loadUsage } from "@/lib/load";
import { accountInfo } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requirePageUser();
  const projects = await loadProjects(user.id);
  if (projects.length > 0) redirect(`/p/${projects[0].slug}`);
  return (
    <Shell
      projects={projects}
      project={null}
      cards={[]}
      usage={await loadUsage(user.id)}
      account={accountInfo(user)}
      user={{ login: user.login, image: user.image }}
    />
  );
}
