import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { requireRequestAccess } from "@/server/authorization/guards";
import { AppError } from "@/server/errors/app-error";
import { USER_ROLES } from "@/constants/roles";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { AccessDenied } from "@/components/shared/access-denied";
import { StatusBadge } from "@/components/shared/status-badge";
import { WorkflowStepper } from "@/components/workflow/workflow-stepper";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function ReviewDetailPage({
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
          description="Only Reviewer accounts can open requests in the review route."
          returnHref="/requests"
          returnLabel="Go to my requests"
        />
      </PageContainer>
    );
  }

  const { id } = await params;

  let record;
  try {
    record = await requireRequestAccess(id, context.user, context.db);
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 404) {
      notFound();
    }
    throw error;
  }

  const { request } = record;

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title={request.title}
        description={`Request ID: ${request.id}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={request.status} />
            <Link
              href="/review"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm", className: "gap-2" })
              )}
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={15}
                aria-hidden="true"
              />
              Back to review queue
            </Link>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Review summary</CardTitle>
          <CardDescription>
            Last updated{" "}
            {new Intl.DateTimeFormat("en-US", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(request.updatedAt)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {request.description}
          </p>
          <div className="border-t pt-5">
            <WorkflowStepper
              status={request.status}
              history={request.workflowEvents.map((event) => ({
                id: event.id,
                fromStatus: event.fromStatus,
                toStatus: event.toStatus,
                actorId: event.actorId,
                occurredAt: event.occurredAt.toISOString(),
              }))}
            />
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
