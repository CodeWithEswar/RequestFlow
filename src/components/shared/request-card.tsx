import type { ReactNode } from "react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import type { Request } from "@/types/request";

interface RequestCardProps {
  request: Request;
  actions?: ReactNode;
}

export function RequestCard({ request, actions }: RequestCardProps) {
  return (
    <Card className="min-w-0 gap-0 py-0 shadow-sm transition-colors hover:border-muted-foreground/30">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="max-w-full break-all font-mono text-xs text-muted-foreground">
            {request.id}
          </span>
          <StatusBadge status={request.status} />
        </div>

        <div className="space-y-2">
          <h3 className="break-words text-base font-semibold">
            {request.title}
          </h3>
          <p className="line-clamp-3 break-words text-sm leading-relaxed text-muted-foreground">
            {request.description}
          </p>
        </div>

        <p className="break-all text-xs text-muted-foreground">
          Created by {request.createdBy}
        </p>
      </CardContent>

      {actions && (
        <CardFooter className="flex flex-wrap items-center justify-end gap-2 border-t p-4">
          {actions}
        </CardFooter>
      )}
    </Card>
  );
}
