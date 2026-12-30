"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AppIcon } from "@/components/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CreateRequestForm } from "@/features/requests/components/create-request-form";
import { useCreateRequest } from "@/features/requests/hooks/use-requests";
import type { CreateRequestInput } from "@/schemas/request.schema";
import type { SerializedRequest } from "@/types/request";

interface CreateRequestDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (created: SerializedRequest) => void;
}

export function CreateRequestDrawer({
  open,
  onOpenChange,
  onCreated,
}: CreateRequestDrawerProps) {
  const createRequest = useCreateRequest();
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const isPending = createRequest.isPending;

  function requestClose() {
    if (isPending) return;
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onOpenChange(false);
  }

  async function handleCreate(values: CreateRequestInput) {
    const created = await createRequest.mutateAsync(values);
    setIsDirty(false);
    onOpenChange(false);
    toast.success("Draft request saved", {
      description: `"${created.title}" has been created as a Draft.`,
    });
    onCreated?.(created);
  }

  return (
    <>
      <Dialog
        open={open}
        disablePointerDismissal={isDirty || isPending}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            requestClose();
          } else {
            onOpenChange(true);
          }
        }}
      >
        <DialogContent
          showCloseButton={!isPending}
          className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border p-0 sm:max-w-[520px]"
        >
          <DialogHeader className="shrink-0 space-y-2 border-b px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 pr-8">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"
                >
                  <AppIcon name="createRequest" size={16} />
                </span>
                <DialogTitle className="truncate text-base font-semibold">
                  Create request
                </DialogTitle>
              </div>
              <StatusBadge status="Draft" />
            </div>
            <DialogDescription>
              Start a new request in your workspace. Initial status is always
              Draft.
            </DialogDescription>
          </DialogHeader>

          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            <CreateRequestForm
              onSubmit={handleCreate}
              onCancel={requestClose}
              onDirtyChange={setIsDirty}
              submitLabel="Save draft"
              pendingLabel="Saving draft..."
            />
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard unsaved changes?"
        description="You have unsaved details in this draft. If you close now, your entered text will be lost."
        confirmLabel="Discard draft"
        destructive
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          setIsDirty(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
