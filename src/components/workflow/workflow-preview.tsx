"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WorkflowSummary } from "@/components/workflow/workflow-summary";
import { WorkflowTimeline } from "@/components/workflow/workflow-timeline";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";
import {
  ALL_WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import { validateTransition } from "@/server/workflow/transition-validator";
import { getActionEligibility } from "@/server/workflow/action-eligibility";
import type { UserRole } from "@/constants/roles";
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
    actorName: "Demo Creator",
    occurredAt: "2026-12-30T09:00:00Z",
  },
  {
    id: "event-002",
    fromStatus: REQUEST_STATUSES.DRAFT,
    toStatus: REQUEST_STATUSES.SUBMITTED,
    actorId: "user-001",
    actorName: "Demo Creator",
    occurredAt: "2026-12-30T09:15:00Z",
  },
  {
    id: "event-003",
    fromStatus: REQUEST_STATUSES.SUBMITTED,
    toStatus: REQUEST_STATUSES.APPROVED,
    actorId: "user-002",
    actorName: "Demo Reviewer",
    occurredAt: "2026-12-30T10:30:00Z",
  },
];

export function WorkflowPreview() {
  const [status, setStatus] = useState<RequestStatus>(
    REQUEST_STATUSES.SUBMITTED
  );
  const [role, setRole] = useState<UserRole>("Creator");
  const [isOwner, setIsOwner] = useState(true);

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
                actorName:
                  status === REQUEST_STATUSES.CANCELLED
                    ? "Demo Creator"
                    : "Demo Reviewer",
                occurredAt: "2026-12-30T10:30:00Z",
              },
            ];

  const actor = {
    id: isOwner ? "user-001" : "other-user",
    name: role === "Creator" ? "Demo Creator" : "Demo Reviewer",
    email: "preview@example.com",
    avatarUrl: null,
    role,
    authSource: "demo" as const,
  };

  const eligibility = getActionEligibility(actor, {
    ...request,
    workflowEvents: events,
  });

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium">Preview workflow status</p>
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={role === "Creator" ? "default" : "outline"}
              onClick={() => setRole("Creator")}
            >
              Creator
            </Button>
            <Button
              size="sm"
              variant={role === "Reviewer" ? "default" : "outline"}
              onClick={() => setRole("Reviewer")}
            >
              Reviewer
            </Button>
            {role === "Creator" && (
              <Button
                size="sm"
                variant={isOwner ? "secondary" : "outline"}
                onClick={() => setIsOwner((prev) => !prev)}
              >
                {isOwner ? "Owned by me" : "Another Creator"}
              </Button>
            )}
          </div>
        </div>

        <div className="border-t pt-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Pure engine action eligibility ({role}
            {role === "Creator" ? (isOwner ? " · owner" : " · non-owner") : ""})
          </p>
          {eligibility.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Resource is hidden from this user — no actions exposed.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {eligibility.map((item) => (
                <Badge
                  key={item.action}
                  variant={item.allowed ? "default" : "outline"}
                  title={item.reason}
                >
                  {item.action}: {item.allowed ? `→ ${item.targetStatus}` : "Denied"}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Design preview only. Uses the pure centralized state machine with mock
          data; no database mutations occur.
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

      <div className="overflow-x-auto rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm font-medium">
          Authoritative transition matrix
        </p>
        <table className="w-full min-w-[460px] text-left text-xs">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Current status</th>
              {ALL_WORKFLOW_ACTIONS.map((action: WorkflowAction) => (
                <th key={action} className="px-2 py-2 font-medium">
                  {action}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.values(REQUEST_STATUSES).map((rowStatus) => (
              <tr key={rowStatus} className="border-b last:border-0">
                <td className="py-2 pr-4 font-medium">{rowStatus}</td>
                {ALL_WORKFLOW_ACTIONS.map((action: WorkflowAction) => {
                  const res = validateTransition(rowStatus, action);
                  return (
                    <td key={action} className="px-2 py-2">
                      {res.valid ? (
                        <Badge variant="secondary">{res.targetStatus}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
