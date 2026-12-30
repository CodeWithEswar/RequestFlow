import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { USER_ROLES } from "@/constants/roles";
import { PageContainer } from "@/components/layout";
import { AccessDenied } from "@/components/shared/access-denied";
import { ReviewSkeleton } from "@/features/review/components/review-skeleton";
import { DecisionHistoryView } from "@/features/review/components/decision-history-view";

export const metadata: Metadata = {
  title: "Decision history",
};

async function DecisionHistoryContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  if (context.user.role !== USER_ROLES.REVIEWER) {
    return (
      <PageContainer className="flex min-h-[60vh] items-center justify-center">
        <AccessDenied
          title="Reviewer access required"
          description="Only Reviewer accounts can access decision history."
          returnHref="/requests"
          returnLabel="Go to my requests"
        />
      </PageContainer>
    );
  }

  return <DecisionHistoryView />;
}

export default function ReviewHistoryPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <ReviewSkeleton history />
        </PageContainer>
      }
    >
      <DecisionHistoryContent />
    </Suspense>
  );
}
