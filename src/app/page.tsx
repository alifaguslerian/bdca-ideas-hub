import { IdeasHubShell } from "@/components/ideas/IdeasHubShell";
import { getStorageMode, listIdeas } from "@/db/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialIdeas = await listIdeas();
  const storageMode = getStorageMode();

  return (
    <IdeasHubShell initialIdeas={initialIdeas} storageMode={storageMode} />
  );
}
