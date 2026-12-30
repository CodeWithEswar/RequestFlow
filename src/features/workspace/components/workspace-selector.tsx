"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { Reveal } from "@/components/landing/reveal";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { WorkspaceArt } from "@/components/shared/workspace-art";
import {
  useSelectWorkspace,
  useSwitchWorkspace,
} from "@/features/workspace/hooks/use-workspace";
import type { publicStatus } from "@/features/workspace/public-status";
import type { WorkspaceType } from "@/types/workspace";

interface WorkspaceSelectorProps {
  availability: Record<WorkspaceType, ReturnType<typeof publicStatus>>;
  selectedWorkspace: WorkspaceType | null;
  activeWorkspace?: WorkspaceType | null;
}

const cards = [
  {
    type: "cloud",
    title: "Cloud Workspace",
    description: "Connect your Google account and manage your requests online.",
    action: "Continue with Cloud",
    switchAction: "Switch to Cloud",
    icon: "cloudWorkspace",
    features: ["Google authentication", "Persistent cloud data", "Personal workspace"],
  },
  {
    type: "local",
    title: "Local Workspace",
    description: "Explore the full workflow with sample requests and demo accounts.",
    action: "Explore Local",
    switchAction: "Switch to Local",
    icon: "localWorkspace",
    features: ["No Google account required", "Creator and Reviewer demos", "Isolated local database"],
  },
] as const;

export function WorkspaceSelector({
  availability,
  selectedWorkspace,
  activeWorkspace = null,
}: WorkspaceSelectorProps) {
  const select = useSelectWorkspace();
  const switchWorkspace = useSwitchWorkspace();
  const [confirmTarget, setConfirmTarget] = useState<WorkspaceType | null>(null);
  const reduce = useReducedMotion();
  const opening =
    select.isPending ||
    select.isSuccess ||
    switchWorkspace.isPending ||
    switchWorkspace.isSuccess;

  return (
    <>
      <Reveal className="rf-choices">
        {cards.map(({ type, title, description, action, switchAction, icon, features }) => {
          const status = availability[type];
          const isCurrent = activeWorkspace === type;
          const isSwitchingOther = activeWorkspace !== null && activeWorkspace !== type;
          const pending =
            opening &&
            (isSwitchingOther
              ? switchWorkspace.variables === type
              : select.variables === type);
          const primary = isCurrent
            ? true
            : activeWorkspace !== null
              ? false
              : type === "cloud" || !availability.cloud.enabled;
          const badgeLabel = isCurrent
            ? "Current"
            : status.enabled && selectedWorkspace === type
              ? "Last used"
              : status.label;
          const errorMessage =
            isSwitchingOther && switchWorkspace.isError && switchWorkspace.variables === type
              ? switchWorkspace.error.message
              : !isSwitchingOther && select.isError && select.variables === type
                ? select.error.message
                : null;

          return (
            <motion.article
              key={type}
              className="rf-choice-card"
              data-workspace={type}
              whileHover={reduce ? undefined : { y: -2 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <WorkspaceArt type={type} />
              <div className="rf-choice-title">
                <h2><AppIcon name={icon} size={21} />{title}</h2>
                <span className="rf-status" data-enabled={isCurrent || status.enabled}>
                  {badgeLabel}
                </span>
              </div>
              <p>{description}</p>
              <ul>
                {features.map(feature => (
                  <li key={feature}><HugeiconsIcon icon={Tick02Icon} size={16} aria-hidden />{feature}</li>
                ))}
              </ul>
              {isCurrent ? (
                <Link href="/dashboard" className="rf-btn rf-primary">
                  Return to dashboard
                  <HugeiconsIcon icon={ArrowRight02Icon} size={17} aria-hidden />
                </Link>
              ) : status.enabled ? (
                <button
                  className={primary ? "rf-btn rf-primary" : "rf-btn rf-secondary"}
                  disabled={opening}
                  aria-busy={pending}
                  aria-live="polite"
                  onClick={() => {
                    if (opening) return;
                    if (isSwitchingOther) {
                      setConfirmTarget(type);
                    } else {
                      select.mutate(type);
                    }
                  }}
                >
                  {pending
                    ? isSwitchingOther
                      ? "Switching…"
                      : "Opening…"
                    : isSwitchingOther
                      ? switchAction
                      : action}
                  <HugeiconsIcon icon={ArrowRight02Icon} size={17} aria-hidden />
                </button>
              ) : (
                <a className="rf-btn rf-secondary" href={status.guide}>{status.action}</a>
              )}
              {errorMessage && <p role="alert">{errorMessage}</p>}
            </motion.article>
          );
        })}
      </Reveal>

      <ConfirmDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open && !switchWorkspace.isPending) setConfirmTarget(null);
        }}
        title={`Switch to ${confirmTarget === "cloud" ? "Cloud" : "Local"} Workspace?`}
        description="Switching workspaces will sign out your current session and clear cached workspace data. Data is not transferred between workspaces."
        confirmLabel="Switch workspace"
        isPending={switchWorkspace.isPending}
        onConfirm={() => {
          if (!confirmTarget) return;
          switchWorkspace.mutate(confirmTarget, {
            onSuccess: () => setConfirmTarget(null),
          });
        }}
      />
    </>
  );
}
