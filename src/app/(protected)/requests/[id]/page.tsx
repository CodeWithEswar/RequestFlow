import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { requireRequestAccess } from "@/server/authorization/guards";
import { AppError } from "@/server/errors/app-error";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestDetailsView } from "@/features/requests/components/request-details-view";

export const metadata: Metadata = {
  title: "Request details",
};

async function RequestDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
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

  return <RequestDetailsView requestId={id} role={context.user.role} />;
}

export default function RequestDetailPage({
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
      <RequestDetailContent params={params} />
    </Suspense>
  );
}
