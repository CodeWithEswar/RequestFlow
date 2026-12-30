import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { getDashboardActivityForWorkspace } from "@/server/services/dashboard.service";
import { getRequestDetailHref } from "@/config/navigation.config";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function ActivityPage() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  const events = await getDashboardActivityForWorkspace(context, 20);

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        icon={<AppIcon name="activity" size={18} />}
        title="Activity"
        description="Recent workflow events across requests you are authorized to view."
      />

      {events.length === 0 ? (
        <EmptyState
          illustration={ILLUSTRATION_ASSETS.emptyActivity}
          title="No workflow activity yet"
          description="Status transitions on requests you can access will appear here chronologically."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent transitions</CardTitle>
            <CardDescription>
              Showing up to the 20 latest authorized events in this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y">
              {events.map((event) => (
                <li key={event.id}>
                  <Link
                    href={getRequestDetailHref(context.user.role, event.requestId)}
                    className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {event.requestTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {event.actor.name} ·{" "}
                        {event.fromStatus
                          ? `${event.fromStatus} → ${event.toStatus}`
                          : `Created as ${event.toStatus}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusBadge status={event.toStatus} />
                      <time
                        dateTime={event.occurredAt}
                        className="font-mono text-xs text-muted-foreground"
                      >
                        {new Intl.DateTimeFormat("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(event.occurredAt))}
                      </time>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        size={14}
                        className="hidden text-muted-foreground sm:block"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}
