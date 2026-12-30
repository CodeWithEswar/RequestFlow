"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SecurityCheckIcon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { AppIcon } from "@/components/icons";
import { ILLUSTRATION_ASSETS, PATTERN_ASSETS } from "@/lib/assets";
import { designConfig } from "@/config/design.config";

const stages = [
  {
    label: "Created",
    detail: "Draft saved safely",
    icon: "drafts" as const,
  },
  {
    label: "Submitted",
    detail: "Awaiting reviewer decision",
    icon: "submitted" as const,
  },
  {
    label: "Resolved",
    detail: "Approved or rejected",
    icon: "resolved" as const,
  },
] as const;

export function AuthBrandPanel() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden border-r bg-card p-10 lg:flex xl:p-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{ backgroundImage: `url(${PATTERN_ASSETS.workflowGrid})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 opacity-80"
        style={{ backgroundImage: `url(${PATTERN_ASSETS.connectionPattern})` }}
      />

      <div className="relative z-10">
        <BrandLockup size="md" showTagline />
      </div>

      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: designConfig.animation.slow }}
        className="relative z-10 max-w-md space-y-6"
      >
        <div className="rounded-2xl border bg-background/85 p-4 shadow-xs">
          <Image
            src={ILLUSTRATION_ASSETS.authentication}
            alt="RequestFlow workflow lifecycle from draft to resolution"
            width={320}
            height={200}
            unoptimized
            className="mx-auto h-40 w-auto select-none"
          />
        </div>

        <div className="space-y-2.5">
          <h2 className="text-3xl font-semibold tracking-tight">
            Structured approvals without the friction.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Track every request from draft to resolution with verified identity,
            server-enforced roles, and an auditable workflow lifecycle.
          </p>
        </div>

        <ol className="grid grid-cols-3 gap-2.5">
          {stages.map((stage, index) => (
            <li
              key={stage.label}
              className="rounded-xl border bg-background/80 p-3"
            >
              <div className="mb-2 flex size-7 items-center justify-center rounded-lg border bg-muted text-foreground">
                <AppIcon name={stage.icon} size={15} />
              </div>
              <p className="text-xs font-semibold">
                {index + 1}. {stage.label}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                {stage.detail}
              </p>
            </li>
          ))}
        </ol>
      </motion.div>

      <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
        <HugeiconsIcon icon={SecurityCheckIcon} size={15} aria-hidden="true" />
        <span>Server-verified identity · Authoritative role enforcement</span>
      </div>
    </aside>
  );
}
