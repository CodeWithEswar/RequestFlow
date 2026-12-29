import { HugeiconsIcon } from "@hugeicons/react";
import {
  File01Icon,
  Clock01Icon,
  CheckmarkCircle02Icon,
  CancelCircleIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { PageSection } from "@/components/layout/page-section";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { PageHeader } from "@/components/shared/page-header";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { RequestCard } from "@/components/shared/request-card";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import { ErrorState } from "@/components/shared/error-state";
import { WorkflowPreview } from "@/components/workflow/workflow-preview";
import { RequestFormPreview } from "@/features/requests/components/request-form-preview";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { Request } from "@/types/request";

const sampleRequests: Request[] = [
  {
    id: "REQ-001",
    title: "Development equipment",
    description: "Requesting a new laptop for the engineering team.",
    status: REQUEST_STATUSES.SUBMITTED,
    createdBy: "user-001",
  },
  {
    id: "REQ-002",
    title: "Software access",
    description: "Requesting access to the project management platform.",
    status: REQUEST_STATUSES.APPROVED,
    createdBy: "user-002",
  },
  {
    id: "REQ-003",
    title: "Travel reimbursement",
    description: "Reimbursement for business travel expenses.",
    status: REQUEST_STATUSES.DRAFT,
    createdBy: "user-001",
  },
];

export default function Home() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-dvh min-w-0 bg-background font-sans"
    >
      <PageContainer className="space-y-8 lg:space-y-10">
        <PageHeader
          title="RequestFlow"
          description="Component system showcase"
          actions={<ThemeSwitcher />}
        />

        <PageSection title="Overview">
          <ResponsiveGrid variant="stats">
            <StatCard
              title="Total requests"
              value={24}
              description="All requests"
              icon={<HugeiconsIcon icon={File01Icon} size={18} />}
            />
            <StatCard
              title="Pending review"
              value={8}
              description="Awaiting decision"
              icon={<HugeiconsIcon icon={Clock01Icon} size={18} />}
            />
            <StatCard
              title="Approved"
              value={12}
              description="Accepted requests"
              icon={<HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} />}
            />
            <StatCard
              title="Rejected"
              value={4}
              description="Declined requests"
              icon={<HugeiconsIcon icon={CancelCircleIcon} size={18} />}
            />
          </ResponsiveGrid>
        </PageSection>

        <PageSection title="Workflow statuses">
          <div className="flex flex-wrap gap-3 rounded-xl border bg-card p-5">
            {Object.values(REQUEST_STATUSES).map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </PageSection>

        <PageSection
          title="Request cards"
          description="Reusable request representations"
        >
          <ResponsiveGrid variant="cards">
            {sampleRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-10 sm:min-h-8"
                    disabled
                  >
                    View details
                  </Button>
                }
              />
            ))}
          </ResponsiveGrid>
        </PageSection>

        <PageSection title="Empty and error states">
          <ResponsiveGrid variant="split">
            <EmptyState
              title="No requests yet"
              description="Create a request to begin your approval workflow."
              action={
                <Button className="min-h-11 sm:min-h-9" disabled>
                  Create request
                </Button>
              }
            />
            <ErrorState />
          </ResponsiveGrid>
        </PageSection>

        <PageSection title="Loading states">
          <LoadingState count={3} />
        </PageSection>

        <PageSection
          title="Request lifecycle"
          description="Visualize request progress and activity."
        >
          <WorkflowPreview />
        </PageSection>

        <PageSection
          title="Request creation"
          description="Form validation and feedback demonstration."
        >
          <RequestFormPreview />
        </PageSection>

        <footer className="border-t py-6 text-xs text-muted-foreground">
          RequestFlow · Component System v0.2
        </footer>
      </PageContainer>
    </main>
  );
}
