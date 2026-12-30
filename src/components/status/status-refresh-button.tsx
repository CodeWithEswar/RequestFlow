"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface StatusRefreshButtonProps {
  isFetching: boolean;
  onRefresh: () => void;
}

export function StatusRefreshButton({
  isFetching,
  onRefresh,
}: StatusRefreshButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isFetching}
      aria-busy={isFetching}
      onClick={onRefresh}
      className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
    >
      <HugeiconsIcon
        icon={isFetching ? Loading03Icon : RefreshIcon}
        size={13}
        className={cn(isFetching && "animate-spin motion-reduce:animate-none")}
        aria-hidden="true"
      />
      <span>{isFetching ? "Refreshing" : "Refresh"}</span>
    </Button>
  );
}
