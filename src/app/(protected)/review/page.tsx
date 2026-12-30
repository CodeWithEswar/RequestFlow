import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { getDashboardSummaryForWorkspace } from "@/server/services/dashboard.service";
import { USER_ROLES } from "@/constants/roles";
import { REQUEST_STATUSES } from "@/constants/request-status";
import { AppIcon } from "@/components/icons";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { AccessDenied } from "@/components/shared/access-denied";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const REVIEWER_TABS = [
  { label: "Queue", status: null, href: "/review" },
  { label: "Submitted", status: REQUEST_STATUSES.SUBMITTED, href: "/review?status=Submitted" },
  { label: "Approved", status: REQUEST_STATUSES.APPROVED, href: "/review?status=Approved" },
  { label: "Rejected", status: REQUEST_STATUSES.REJECTED, href: "/review?status=Rejected" },
] as const;

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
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
          description="Only Reviewer accounts can access the review queue. Use My requests to track your own submissions."
          returnHref="/requests"
          returnLabel="Go to my requests"
        />
      </PageContainer>
    );
  }

  const params = await searchParams;
  const activeStatus =
    typeof params.status === "string" ? params.status : null;
  const summary = await getDashboardSummaryForWorkspace(context);

  const countFor = (status: string | null) => {
    if (summary.role !== "Reviewer") return undefined;
    if (!status) return summary.pendingReview;
    return summary.byStatus[status as keyof typeof summary.byStatus];
  };

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        icon={<AppIcon name="reviewQueue" size={18} />}
        title="Review queue"
        description="Inspect submitted requests and review previously resolved decisions."
      />

      <nav
        aria-label="Filter review queue by status"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {REVIEWER_TABS.map((tab) => {
          const active = activeStatus === tab.status;
          const count = countFor(tab.status);
          return (
            <Link
              key={tab.label}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              {count !== undefined && (
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    active ? "opacity-85" : "text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <EmptyState
        illustration={ILLUSTRATION_ASSETS.emptyReview}
        title={
          activeStatus
            ? `${activeStatus} review view ready`
            : "Reviewer workspace ready"
        }
        description="The full Reviewer queue table, decision controls, and audit details connect to the REST API in the next phase."
        action={
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Back to overview
          </Link>
        }
      />
    </PageContainer>
  );
}
