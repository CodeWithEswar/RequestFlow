import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { USER_ROLES } from "@/constants/roles";
import { PageContainer } from "@/components/layout";
import { AccessDenied } from "@/components/shared/access-denied";
import { ReviewerWorkspace } from "@/features/review/components/reviewer-workspace";
import { ReviewSkeleton } from "@/features/review/components/review-skeleton";

export const metadata: Metadata = {
  title: "Review queue",
};

async function ReviewContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  if (context.user.role !== USER_ROLES.REVIEWER) {
    return (
      <PageContainer className="flex min-h-[60vh] items-center justify-center">
        <AccessDenied
          title="Reviewer access required"
          description="Only Reviewer accounts can access the review queue. Use My requests to track your own submissions."
          returnHref="/requests"
          returnLabel="Go to my requests"
        />
      </PageContainer>
    );
  }

  return <ReviewerWorkspace />;
}

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <ReviewSkeleton />
        </PageContainer>
      }
    >
      <ReviewContent />
    </Suspense>
  );
}
