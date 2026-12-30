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
import { useUpdateDraftRequest } from "@/features/requests/hooks/use-requests";
import { isApiClientError } from "@/lib/api/api-error";
import type { UpdateRequestInput } from "@/schemas/request.schema";
import type { SerializedRequest } from "@/types/request";

interface EditRequestDrawerProps {
  request: SerializedRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (updated: SerializedRequest) => void;
}

export function EditRequestDrawer({
  request,
  open,
  onOpenChange,
  onUpdated,
}: EditRequestDrawerProps) {
  const updateDraft = useUpdateDraftRequest();
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const isPending = updateDraft.isPending;

  function requestClose() {
    if (isPending) return;
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onOpenChange(false);
  }

  async function handleSave(values: UpdateRequestInput) {
    if (!request) return;
    try {
      const updated = await updateDraft.mutateAsync({
        id: request.id,
        input: values,
      });
      setIsDirty(false);
      onOpenChange(false);
      toast.success("Draft updated", {
        description: `Changes to "${updated.request.title}" have been saved.`,
      });
      onUpdated?.(updated.request);
    } catch (error) {
      if (isApiClientError(error) && error.isConflict) {
        toast.error("Draft could not be updated", {
          description:
            "This request was submitted or modified elsewhere. Refreshed to latest status.",
        });
        setIsDirty(false);
        onOpenChange(false);
        return;
      }
      throw error;
    }
  }

  return (
    <>
      <Dialog
        open={open && Boolean(request)}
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
                  <AppIcon name="drafts" size={16} />
                </span>
                <DialogTitle className="truncate text-base font-semibold">
                  Edit draft
                </DialogTitle>
              </div>
              <StatusBadge status="Draft" />
            </div>
            <DialogDescription className="truncate font-mono text-xs">
              {request?.id}
            </DialogDescription>
          </DialogHeader>

          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {request && (
              <CreateRequestForm
                key={`${request.id}-${request.updatedAt}`}
                defaultValues={{
                  title: request.title,
                  description: request.description,
                }}
                onSubmit={handleSave}
                onCancel={requestClose}
                onDirtyChange={setIsDirty}
                submitLabel="Save changes"
                pendingLabel="Saving changes..."
                showDraftNotice={false}
                resetOnSuccess={false}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard unsaved changes?"
        description="Your edits to this draft have not been saved yet."
        confirmLabel="Discard changes"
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
