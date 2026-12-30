"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { useSelectWorkspace } from "@/features/workspace/hooks/use-workspace";
import type { publicStatus } from "@/features/workspace/public-status";
import type { WorkspaceType } from "@/types/workspace";

interface WorkspaceSelectorProps {
  availability: Record<WorkspaceType, ReturnType<typeof publicStatus>>;
  selectedWorkspace: WorkspaceType | null;
}

const cards = [
  {
    type: "cloud",
    title: "Cloud Workspace",
    description: "Connect your Google account and manage your requests online.",
    action: "Continue with Cloud",
    icon: "cloudWorkspace",
    features: ["Google authentication", "Persistent cloud data", "Personal workspace"],
  },
  {
    type: "local",
    title: "Local Workspace",
    description: "Explore the full workflow with sample requests and demo accounts.",
    action: "Explore Local",
    icon: "localWorkspace",
    features: ["No Google account required", "Creator and Reviewer demos", "Isolated local database"],
  },
] as const;

export function WorkspaceSelector({ availability, selectedWorkspace }: WorkspaceSelectorProps) {
  const select = useSelectWorkspace();
  const reduce = useReducedMotion();
  const opening = select.isPending || select.isSuccess;

  return (
    <div className="rf-choices">
      {cards.map(({ type, title, description, action, icon, features }) => {
        const status = availability[type];
        const pending = opening && select.variables === type;
        const primary = type === "cloud" || !availability.cloud.enabled;
        return (
          <motion.article
            key={type}
            className="rf-choice-card"
            data-workspace={type}
            whileHover={reduce ? undefined : { y: -2 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <Image src={ILLUSTRATION_ASSETS[icon]} width={180} height={96}
              alt="" unoptimized loading="eager" />
            <div className="rf-choice-title">
              <h2><AppIcon name={icon} size={21} />{title}</h2>
              <span className="rf-status" data-enabled={status.enabled}>
                {status.enabled && selectedWorkspace === type ? "Last used" : status.label}
              </span>
            </div>
            <p>{description}</p>
            <ul>
              {features.map(feature => (
                <li key={feature}><HugeiconsIcon icon={Tick02Icon} size={16} aria-hidden />{feature}</li>
              ))}
            </ul>
            {status.enabled ? (
              <button
                className={primary ? "rf-btn rf-primary" : "rf-btn rf-secondary"}
                disabled={opening}
                aria-busy={pending}
                aria-live="polite"
                onClick={() => { if (!opening) select.mutate(type); }}
              >
                {pending ? "Opening…" : action}
                <HugeiconsIcon icon={ArrowRight02Icon} size={17} aria-hidden />
              </button>
            ) : (
              <a className="rf-btn rf-secondary" href={status.guide}>{status.action}</a>
            )}
            {select.isError && select.variables === type && (
              <p role="alert">{select.error.message}</p>
            )}
          </motion.article>
        );
      })}
    </div>
  );
}
