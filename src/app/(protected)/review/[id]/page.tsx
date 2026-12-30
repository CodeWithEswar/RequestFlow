import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { requireRequestAccess } from "@/server/authorization/guards";
import { AppError } from "@/server/errors/app-error";
import { USER_ROLES } from "@/constants/roles";
import { PageContainer } from "@/components/layout";
import { AccessDenied } from "@/components/shared/access-denied";
import { Skeleton } from "@/components/ui/skeleton";
import { ReviewStudioView } from "@/features/review/components/review-studio-view";

export const metadata: Metadata = {
  title: "Review request",
};

async function ReviewDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  if (context.user.role !== USER_ROLES.REVIEWER) {
    return (
      <PageContainer className="flex min-h-[60vh] items-center justify-center">
        <AccessDenied
          title="Reviewer access required"
          description="Only Reviewer accounts can open requests in the Review Studio."
          returnHref="/requests"
          returnLabel="Go to my requests"
        />
      </PageContainer>
    );
  }

  const { id } = await params;

  try {
    await requireRequestAccess(id, context.user, context.db);
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 404) {
      notFound();
    }
    throw error;
  }

  return <ReviewStudioView requestId={id} />;
}

export default function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <Skeleton className="h-24 w-full rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-72 w-full rounded-xl motion-reduce:animate-none" />
        </PageContainer>
      }
    >
      <ReviewDetailContent params={params} />
    </Suspense>
  );
}
