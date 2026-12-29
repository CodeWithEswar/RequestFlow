"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CreateRequestDialog } from "@/features/requests/components/create-request-dialog";
import { RequestCard } from "@/components/shared/request-card";
import { EmptyState } from "@/components/shared/empty-state";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { Request } from "@/types/request";
import type { CreateRequestInput } from "@/schemas/request.schema";

export function RequestFormPreview() {
  const [requests, setRequests] = useState<Request[]>([]);

  async function createRequest(values: CreateRequestInput) {
    // Simulated network latency for UI testing.
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 700);
    });

    const request: Request = {
      id: crypto.randomUUID(),
      title: values.title,
      description: values.description,
      status: REQUEST_STATUSES.DRAFT,
      createdBy: "preview-user",
    };

    setRequests((previous) => [request, ...previous]);

    toast.success("Request draft created", {
      description: "Created in the temporary design preview.",
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="space-y-1">
          <p className="text-sm font-medium">Create request preview</p>
          <p className="text-xs text-muted-foreground">
            Temporary local data. No backend connection.
          </p>
        </div>

        <CreateRequestDialog onCreate={createRequest} />
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No preview requests"
          description="Create a draft to test form validation and request card rendering."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {requests.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </div>
      )}
    </div>
  );
}
