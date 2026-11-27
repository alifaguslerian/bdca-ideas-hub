import { cookies } from "next/headers";
import { IdeasHubShell } from "@/components/ideas/IdeasHubShell";
import { getStorageMode, listIdeas } from "@/db/repository";
import { verifyVoterCookieValue, VOTER_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const voterFingerprint = verifyVoterCookieValue(
    cookieStore.get(VOTER_COOKIE_NAME)?.value
  );
  const [initialIdeas, storageMode] = await Promise.all([
    listIdeas({}, voterFingerprint),
    Promise.resolve(getStorageMode()),
  ]);

  return (
    <IdeasHubShell initialIdeas={initialIdeas} storageMode={storageMode} />
  );
}
