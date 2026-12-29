import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";

async function RootRedirect() {
  const context = await resolveWorkspaceContext();
  if (context) {
    redirect("/dashboard");
    return null;
  }
  redirect("/workspace");
  return null;
}

export default function HomePage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center justify-center bg-background"
    >
      <Suspense
        fallback={
          <PageContainer size="compact">
            <div className="mx-auto flex max-w-xs flex-col items-center gap-4">
              <Skeleton className="size-12 rounded-2xl" />
              <Skeleton className="h-4 w-40" />
            </div>
          </PageContainer>
        }
      >
        <RootRedirect />
      </Suspense>
    </main>
  );
}
