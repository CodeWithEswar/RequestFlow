import { HugeiconsIcon } from "@hugeicons/react";
import {
  File01Icon,
  Clock01Icon,
  CheckmarkCircle02Icon,
  CancelCircleIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { SectionHeader } from "@/components/shared/section-header";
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
    <main className="min-h-dvh bg-background font-sans">
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="RequestFlow"
          description="Component system showcase"
          actions={<ThemeSwitcher />}
        />

        <section className="space-y-4">
          <SectionHeader title="Overview" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeader title="Workflow statuses" />
          <div className="flex flex-wrap gap-3 rounded-xl border bg-card p-5">
            {Object.values(REQUEST_STATUSES).map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Request cards"
            description="Reusable request representations"
          />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sampleRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                actions={
                  <Button variant="outline" size="sm" disabled>
                    View details
                  </Button>
                }
              />
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeader title="Empty and error states" />
          <div className="grid gap-4 md:grid-cols-2">
            <EmptyState
              title="No requests yet"
              description="Create a request to begin your approval workflow."
              action={<Button disabled>Create request</Button>}
            />
            <ErrorState />
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeader title="Loading states" />
          <LoadingState count={3} />
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Request lifecycle"
            description="Visualize request progress and activity."
          />
          <WorkflowPreview />
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Request creation"
            description="Form validation and feedback demonstration."
          />
          <RequestFormPreview />
        </section>

        <footer className="border-t py-6 text-xs text-muted-foreground">
          RequestFlow · Component System v0.2
        </footer>
      </div>
    </main>
  );
}
