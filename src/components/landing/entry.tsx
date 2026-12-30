import { cache, Suspense } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";

export const currentWorkspace = cache(async () => (await resolveWorkspaceContext())?.workspace);

function EntryLink({ signedIn = false }) {
  return (
    <Link href={signedIn ? "/dashboard" : "/workspace"} prefetch={false} className="rf-btn rf-primary">
      {signedIn ? "Open Dashboard" : "Get started"}
      <HugeiconsIcon icon={ArrowRight02Icon} size={18} aria-hidden />
    </Link>
  );
}

async function SessionLink() {
  return <EntryLink signedIn={Boolean(await currentWorkspace())} />;
}

export function Entry() {
  return <Suspense fallback={<EntryLink />}><SessionLink /></Suspense>;
}
