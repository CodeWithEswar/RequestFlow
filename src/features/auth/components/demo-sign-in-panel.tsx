"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDemoSignIn } from "@/features/auth/hooks/use-auth";

const demoCards = [
  {
    account: "creator" as const,
    role: "Creator",
    name: "Demo Creator",
    email: "creator@example.com",
    description: "Create draft requests, submit them for review, and cancel pending items.",
    icon: "creator" as const,
  },
  {
    account: "reviewer" as const,
    role: "Reviewer",
    name: "Demo Reviewer",
    email: "reviewer@example.com",
    description: "Review submitted requests and approve or reject them with audit history.",
    icon: "reviewer" as const,
  },
] as const;

export function DemoSignInPanel() {
  const demoSignIn = useDemoSignIn();
  const [activeAccount, setActiveAccount] = useState<
    "creator" | "reviewer" | null
  >(null);

  function handleSelect(account: "creator" | "reviewer") {
    if (demoSignIn.isPending) return;
    setActiveAccount(account);
    demoSignIn.mutate(account, {
      onSettled: () => setActiveAccount(null),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Local demonstration</Badge>
        <span className="text-xs text-muted-foreground">
          No Google account required
        </span>
      </div>

      <div className="space-y-3">
        {demoCards.map((card) => {
          const isThisPending =
            demoSignIn.isPending && activeAccount === card.account;
          return (
            <div
              key={card.account}
              className="rounded-xl border bg-background p-4 transition-colors hover:border-muted-foreground/40"
            >
              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"
                >
                  <AppIcon name={card.icon} size={20} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{card.role}</p>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {card.email}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {card.description}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant={card.account === "creator" ? "default" : "outline"}
                className="mt-4 min-h-11 w-full justify-between"
                disabled={demoSignIn.isPending}
                aria-busy={isThisPending}
                onClick={() => handleSelect(card.account)}
              >
                <span>
                  {isThisPending
                    ? `Signing in as ${card.role}...`
                    : `Continue as ${card.role}`}
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  aria-hidden="true"
                />
              </Button>
            </div>
          );
        })}
      </div>

      {demoSignIn.isError && (
        <p role="alert" className="text-xs text-destructive">
          {demoSignIn.error.message}
        </p>
      )}

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Uses an isolated local SQLite demonstration database with opaque
        server-side sessions.
      </p>
    </div>
  );
}
