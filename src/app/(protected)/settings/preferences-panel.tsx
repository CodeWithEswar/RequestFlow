"use client";

import { useSidebar } from "@/hooks/use-sidebar";
import { useRequestsViewMode } from "@/hooks/use-requests-view";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { cn } from "@/lib/utils";

interface PreferencesPanelProps {
  role: UserRole;
}

export function PreferencesPanel({ role }: PreferencesPanelProps) {
  const { isCollapsed, setCollapsed } = useSidebar();
  const { viewMode, setViewMode } = useRequestsViewMode();
  const isCreator = role === USER_ROLES.CREATOR;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">Desktop sidebar</p>
          <p className="text-xs text-muted-foreground">
            Choose whether the navigation sidebar starts expanded or collapsed.
          </p>
        </div>
        <div
          role="group"
          aria-label="Desktop sidebar preference"
          className="inline-flex w-fit rounded-lg border bg-background p-0.5"
        >
          <button
            type="button"
            aria-pressed={!isCollapsed}
            onClick={() => setCollapsed(false)}
            className={cn(
              "min-h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              !isCollapsed
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            Expanded
          </button>
          <button
            type="button"
            aria-pressed={isCollapsed}
            onClick={() => setCollapsed(true)}
            className={cn(
              "min-h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCollapsed
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            Collapsed
          </button>
        </div>
      </div>

      {isCreator && (
        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">
              My requests layout
            </p>
            <p className="text-xs text-muted-foreground">
              Default presentation on desktop screens.
            </p>
          </div>
          <div
            role="group"
            aria-label="My requests layout preference"
            className="inline-flex w-fit rounded-lg border bg-background p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={cn(
                "min-h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                viewMode === "table"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              Table
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={cn(
                "min-h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              Grid
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
