"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorkflowSummary } from "@/components/workflow/workflow-summary";
import { WorkflowTimeline } from "@/components/workflow/workflow-timeline";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";
import type { Request } from "@/types/request";
import type { WorkflowEvent } from "@/types/workflow";

const previewRequest: Request = {
  id: "REQ-DEMO-001",
  title: "Development equipment",
  description: "Requesting a new development laptop.",
  status: REQUEST_STATUSES.DRAFT,
  createdBy: "user-001",
};

const sampleEvents: WorkflowEvent[] = [
  {
    id: "event-001",
    fromStatus: null,
    toStatus: REQUEST_STATUSES.DRAFT,
    actorId: "user-001",
    occurredAt: "2026-12-30T09:00:00Z",
  },
  {
    id: "event-002",
    fromStatus: REQUEST_STATUSES.DRAFT,
    toStatus: REQUEST_STATUSES.SUBMITTED,
    actorId: "user-001",
    occurredAt: "2026-12-30T09:15:00Z",
  },
  {
    id: "event-003",
    fromStatus: REQUEST_STATUSES.SUBMITTED,
    toStatus: REQUEST_STATUSES.APPROVED,
    actorId: "user-002",
    occurredAt: "2026-12-30T10:30:00Z",
  },
];

export function WorkflowPreview() {
  const [status, setStatus] = useState<RequestStatus>(
    REQUEST_STATUSES.SUBMITTED
  );

  const request: Request = {
    ...previewRequest,
    status,
  };

  const events: WorkflowEvent[] =
    status === REQUEST_STATUSES.DRAFT
      ? sampleEvents.slice(0, 1)
      : status === REQUEST_STATUSES.SUBMITTED
        ? sampleEvents.slice(0, 2)
        : status === REQUEST_STATUSES.APPROVED
          ? sampleEvents
          : [
              ...sampleEvents.slice(0, 2),
              {
                id: "event-demo-final",
                fromStatus: REQUEST_STATUSES.SUBMITTED,
                toStatus: status,
                actorId:
                  status === REQUEST_STATUSES.CANCELLED
                    ? "user-001"
                    : "user-002",
                occurredAt: "2026-12-30T10:30:00Z",
              },
            ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm font-medium">Preview workflow status</p>
        <div className="flex flex-wrap gap-2">
          {Object.values(REQUEST_STATUSES).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={status === value ? "default" : "outline"}
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {value}
            </Button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Design preview only. These controls do not perform actual request
          transitions.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <WorkflowSummary request={request} history={events} />
        <div className="rounded-xl border bg-card p-5">
          <h3 className="mb-6 text-base font-semibold">
            Sample activity history
          </h3>
          <WorkflowTimeline events={events} />
        </div>
      </div>
    </div>
  );
}
