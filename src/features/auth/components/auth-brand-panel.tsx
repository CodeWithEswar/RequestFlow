"use client";

import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  File01Icon,
  Clock01Icon,
  CheckmarkCircle02Icon,
  SecurityCheckIcon,
  UserCheck01Icon,
} from "@hugeicons/core-free-icons";
import { appConfig } from "@/config/app.config";
import { designConfig } from "@/config/design.config";

const stages = [
  {
    label: "Created",
    detail: "Draft saved safely",
    icon: File01Icon,
  },
  {
    label: "Submitted",
    detail: "Awaiting reviewer decision",
    icon: Clock01Icon,
  },
  {
    label: "Resolved",
    detail: "Approved or declined",
    icon: CheckmarkCircle02Icon,
  },
] as const;

export function AuthBrandPanel() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden border-r bg-card p-10 lg:flex xl:p-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,var(--accent)_0%,transparent_48%)] opacity-50"
      />

      <div className="relative z-10 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl border bg-background font-semibold tracking-tight shadow-xs">
          RF
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight">
            {appConfig.name}
          </p>
          <p className="text-xs text-muted-foreground">{appConfig.tagline}</p>
        </div>
      </div>

      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: designConfig.animation.slow }}
        className="relative z-10 max-w-md space-y-8"
      >
        <div className="space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight">
            Structured approvals without the friction.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Track every request from draft to resolution with verified identity,
            server-enforced roles, and an auditable workflow lifecycle.
          </p>
        </div>

        <div className="rounded-2xl border bg-background/80 p-5 shadow-xs backdrop-blur-xs">
          <p className="mb-4 text-xs font-medium text-muted-foreground">
            Controlled workflow lifecycle
          </p>
          <ol className="space-y-4">
            {stages.map((stage, index) => (
              <li key={stage.label} className="flex items-start gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted">
                  <HugeiconsIcon
                    icon={stage.icon}
                    size={16}
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {index + 1}. {stage.label}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stage.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-background/70 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <HugeiconsIcon
                icon={File01Icon}
                size={16}
                aria-hidden="true"
              />
              Creator workspace
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Draft, submit, and monitor your approval requests.
            </p>
          </div>
          <div className="rounded-xl border bg-background/70 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <HugeiconsIcon
                icon={UserCheck01Icon}
                size={16}
                aria-hidden="true"
              />
              Reviewer workspace
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Evaluate submitted requests with clear decisions.
            </p>
          </div>
        </div>
      </motion.div>

      <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
        <HugeiconsIcon icon={SecurityCheckIcon} size={15} aria-hidden="true" />
        <span>Server-verified identity · Authoritative role enforcement</span>
      </div>
    </aside>
  );
}
