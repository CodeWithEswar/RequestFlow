"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshCcwIcon } from "@hugeicons/core-free-icons";
import { AppIcon, type AppIconName } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import type { RequestStatus } from "@/constants/request-status";
import { ACTION_CONFIRMATION_COPY } from "@/constants/workflow-actions";
import type { UserRole } from "@/constants/roles";
import { hasPermission } from "@/lib/permissions";
import { getAllowedTransitions, isTerminalStatus } from "@/server/workflow/transition-validator";

type Event = { status: RequestStatus; role: UserRole };
const draft: Event = { status: "Draft", role: "Creator" };

const stepIcons: Record<RequestStatus | "Decision", AppIconName> = {
  Draft: "drafts",
  Submitted: "submitted",
  Decision: "reviewer",
  Approved: "approved",
  Rejected: "rejected",
  Cancelled: "cancelled",
};

export function WorkflowDemo() {
  const [events, setEvents] = useState([draft]);
  const [role, setRole] = useState<UserRole>("Creator");
  const controls = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { status } = events[events.length - 1];
  const done = isTerminalStatus(status);
  const actions = getAllowedTransitions(status).filter(def => hasPermission(role, def.requiredPermission));
  const steps = done ? events.map(event => event.status) : (["Draft", "Submitted", "Decision"] as const);

  function reset() {
    setEvents([draft]);
    setRole("Creator");
  }

  function advance(target: RequestStatus) {
    setEvents([...events, { status: target, role }]);
    if (target === "Submitted") setRole("Reviewer");
    // The action that held focus is about to disappear.
    controls.current?.focus({ preventScroll: true });
  }

  return (
    <div className="rf-demo" data-status={status}>
      <div className="rf-demo-bar">
        <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <AppIcon name="requests" size={15} /> REQ-DEMO-001
        </span>
        <button className="rf-reset" onClick={reset}>
          <HugeiconsIcon icon={RefreshCcwIcon} size={14} aria-hidden /> Reset
        </button>
      </div>
      <div className="rf-demo-layout">
        <div className="rf-demo-request">
          <h3>Development equipment request</h3>
          <p className="rf-demo-summary">
            Requesting a second monitor and keyboard for development work.
          </p>
          <div className="rf-demo-meta">
            <span className="rf-demo-actor">
              <span className="rf-demo-avatar"><AppIcon name="creator" size={15} /></span>
              Demo Creator
            </span>
            <div className="rf-demo-status" role="status" aria-atomic="true">
              <div className="rf-change inline-flex" key={status}><StatusBadge status={status} /></div>
              <span className="sr-only">{done ? "Workflow complete." : "Acting as " + role}</span>
            </div>
          </div>
          <ol aria-label="Request progress" className="rf-progress">
            {steps.map((step, index) => (
              <li key={step}
                aria-current={index === events.length - 1 ? "step" : undefined}
                data-reached={index < events.length}>
                {index > 0 && (
                  <span className="rf-track" aria-hidden>
                    <motion.span initial={false} animate={{ scaleX: index < events.length ? 1 : 0 }}
                      transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }} />
                  </span>
                )}
                <span className="rf-step"><AppIcon name={stepIcons[step]} size={16} /></span>
                {step}
              </li>
            ))}
          </ol>
          <div ref={controls} tabIndex={-1} role="group" aria-label="Demo controls" className="rf-demo-controls">
            {done ? (
              <>
                <p className="rf-change text-sm">Request {status.toLowerCase()} by {role}.</p>
                <button className="rf-btn rf-primary" onClick={() => { reset(); controls.current?.focus(); }}>
                  Try again
                </button>
              </>
            ) : (
              <>
                <div className="rf-demo-role">
                  <span>Acting as <strong>{role}</strong></span>
                  {status === "Submitted" && (
                    <button className="rf-switch" onClick={() => setRole(role === "Creator" ? "Reviewer" : "Creator")}>
                      {role === "Creator" ? "Review as Reviewer" : "Switch to Creator"}
                    </button>
                  )}
                </div>
                <div className="rf-change rf-demo-buttons" key={role}>
                  {actions.map(({ action, targetStatus }) => (
                    <button key={action} onClick={() => advance(targetStatus)}
                      className={"rf-btn " + (ACTION_CONFIRMATION_COPY[action].destructive ? "rf-secondary" : "rf-primary")}>
                      {action === "Submit" ? "Submit request" : action}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="rf-demo-history">
          <h3>Activity history</h3>
          <ol className="rf-history">
            {events.map(event => (
              <li key={event.status} className="rf-change" data-status={event.status}>
                <span className="rf-demo-avatar"><AppIcon name={stepIcons[event.status]} size={15} /></span>
                <div>
                  <p className="text-sm font-medium">Request {event.status === "Draft" ? "created" : event.status.toLowerCase()}</p>
                  <p className="text-xs text-muted-foreground">{event.role}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
