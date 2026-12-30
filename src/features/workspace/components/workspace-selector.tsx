"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  AlertCircleIcon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { designConfig } from "@/config/design.config";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { useSelectWorkspace } from "@/features/workspace/hooks/use-workspace";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

interface WorkspaceSelectorProps {
  availability: WorkspaceAvailability;
  selectedWorkspace: WorkspaceType | null;
}

const WORKSPACE_CARDS = [
  {
    type: "cloud" as const,
    title: "Cloud Workspace",
    description: "Authenticated workspace powered by Google sign-in.",
    actionLabel: "Continue with Cloud",
    icon: "cloudWorkspace" as const,
    illustration: ILLUSTRATION_ASSETS.cloudWorkspace,
    features: [
      "Google sign-in via Supabase Auth",
      "Personal authenticated account",
      "Persistent server-side SQLite request data",
      "Secure account sessions & server roles",
    ],
  },
  {
    type: "local" as const,
    title: "Local Workspace",
    description: "Explore RequestFlow safely without a Google account.",
    actionLabel: "Continue with Local",
    icon: "localWorkspace" as const,
    illustration: ILLUSTRATION_ASSETS.localWorkspace,
    features: [
      "No Google account required",
      "Demo Creator and Reviewer identities",
      "Isolated local SQLite demo database",
      "Local evaluation support",
    ],
  },
] as const;

export function WorkspaceSelector({
  availability,
  selectedWorkspace,
}: WorkspaceSelectorProps) {
  const selectWorkspace = useSelectWorkspace();
  const shouldReduceMotion = useReducedMotion();
  const [pendingType, setPendingType] = useState<WorkspaceType | null>(null);

  function handleSelect(type: WorkspaceType) {
    if (selectWorkspace.isPending || !availability[type].enabled) return;
    setPendingType(type);
    selectWorkspace.mutate(type, {
      onSettled: () => setPendingType(null),
    });
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      {WORKSPACE_CARDS.map((card, index) => {
        const status = availability[card.type];
        const isPending =
          selectWorkspace.isPending && pendingType === card.type;
        const isPreferred = selectedWorkspace === card.type;

        return (
          <motion.div
            key={card.type}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: designConfig.animation.normal,
              delay: shouldReduceMotion ? 0 : index * 0.06,
            }}
            className="flex"
          >
            <Card className="flex w-full min-w-0 flex-col justify-between shadow-sm transition-colors hover:border-muted-foreground/40">
              <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl border bg-muted text-foreground"
                  >
                    <AppIcon name={card.icon} size={20} />
                  </div>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {isPreferred && status.enabled && (
                      <Badge variant="secondary">Last used</Badge>
                    )}
                    {!status.enabled && (
                      <Badge variant="outline">Unavailable</Badge>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border bg-muted/30 px-4 py-3">
                  <Image
                    src={card.illustration}
                    alt=""
                    aria-hidden="true"
                    width={180}
                    height={96}
                    unoptimized
                    className="mx-auto h-20 w-auto select-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <CardTitle className="text-xl">{card.title}</CardTitle>
                  <CardDescription>{card.description}</CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <ul className="space-y-2.5">
                  {card.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm text-muted-foreground"
                    >
                      <HugeiconsIcon
                        icon={CheckmarkCircle02Icon}
                        size={16}
                        className="mt-0.5 shrink-0 text-foreground/70"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {!status.enabled && status.reason && (
                  <div
                    role="note"
                    className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/40 p-3 text-xs text-muted-foreground"
                  >
                    <HugeiconsIcon
                      icon={AlertCircleIcon}
                      size={15}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{status.reason}</span>
                  </div>
                )}
              </CardContent>

              <CardFooter className="border-t pt-4">
                <Button
                  type="button"
                  variant={card.type === "cloud" ? "default" : "outline"}
                  className="min-h-11 w-full justify-between"
                  disabled={!status.enabled || selectWorkspace.isPending}
                  aria-busy={isPending}
                  onClick={() => handleSelect(card.type)}
                >
                  <span>{isPending ? "Opening..." : card.actionLabel}</span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={16}
                    aria-hidden="true"
                  />
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
