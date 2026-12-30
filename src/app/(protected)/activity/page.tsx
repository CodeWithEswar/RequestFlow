import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityFeed } from "./activity-feed";

export const metadata: Metadata = {
  title: "Activity",
};

async function ActivityContent() {
  const context = await resolveWorkspaceContext();
  if (!context) redirect("/workspace");

  return (
    <ActivityFeed
      workspace={context.workspace}
      role={context.user.role}
      userId={context.user.id}
    />
  );
}

export default function ActivityPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <Skeleton className="h-12 w-48 motion-reduce:animate-none" />
          <Skeleton className="h-64 w-full rounded-xl motion-reduce:animate-none" />
        </PageContainer>
      }
    >
      <ActivityContent />
    </Suspense>
  );
}
