import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { USER_ROLES } from "@/constants/roles";
import { PageContainer } from "@/components/layout";
import { AccessDenied } from "@/components/shared/access-denied";
import { CreatorWorkspace } from "@/features/requests/components/creator-workspace";
import { RequestListSkeleton } from "@/features/requests/components/request-list-skeleton";

export const metadata: Metadata = {
  title: "My requests",
};

async function RequestsContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  if (context.user.role !== USER_ROLES.CREATOR) {
    return (
      <PageContainer className="flex min-h-[60vh] items-center justify-center">
        <AccessDenied
          title="Creator workspace required"
          description="Your Reviewer account cannot access Creator request listings. Use the Review queue to inspect submitted and resolved requests."
          returnHref="/review"
          returnLabel="Go to review queue"
        />
      </PageContainer>
    );
  }

  return <CreatorWorkspace />;
}

export default function RequestsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <RequestListSkeleton />
        </PageContainer>
      }
    >
      <RequestsContent />
    </Suspense>
  );
}
