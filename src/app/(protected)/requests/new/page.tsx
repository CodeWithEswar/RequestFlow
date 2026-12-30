import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { USER_ROLES } from "@/constants/roles";
import { PageContainer } from "@/components/layout";
import { AccessDenied } from "@/components/shared/access-denied";
import { Skeleton } from "@/components/ui/skeleton";
import { NewRequestPageClient } from "@/features/requests/components/new-request-page-client";

export const metadata: Metadata = {
  title: "New request",
};

async function NewRequestContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  if (context.user.role !== USER_ROLES.CREATOR) {
    return (
      <PageContainer className="flex min-h-[60vh] items-center justify-center">
        <AccessDenied
          title="Creator permission required"
          description="Only Creator accounts can create new approval requests."
          returnHref="/review"
          returnLabel="Go to review queue"
        />
      </PageContainer>
    );
  }

  return <NewRequestPageClient />;
}

export default function NewRequestPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <Skeleton className="h-12 w-56 motion-reduce:animate-none" />
          <Skeleton className="h-80 w-full rounded-xl motion-reduce:animate-none" />
        </PageContainer>
      }
    >
      <NewRequestContent />
    </Suspense>
  );
}
