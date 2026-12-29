import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { WorkflowStepper } from "@/components/workflow/workflow-stepper";
import { WORKFLOW_DISPLAY } from "@/constants/workflow-display";
import type { Request } from "@/types/request";
import type { WorkflowEvent } from "@/types/workflow";

interface WorkflowSummaryProps {
  request: Request;
  history?: WorkflowEvent[];
}

export function WorkflowSummary({ request, history }: WorkflowSummaryProps) {
  const display = WORKFLOW_DISPLAY[request.status];

  return (
    <Card className="gap-4 shadow-sm">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Request lifecycle</CardTitle>
          <StatusBadge status={request.status} />
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="rounded-lg border bg-muted/40 p-4">
          <h3 className="text-sm font-semibold">{display.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {display.description}
          </p>
        </div>

        <WorkflowStepper status={request.status} history={history} />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <span className="text-xs text-muted-foreground">Workflow state</span>
          <span className="text-xs font-medium">
            {display.terminal ? "Closed" : "Active"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
