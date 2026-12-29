"use client";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  ACTION_CONFIRMATION_COPY,
  type WorkflowAction,
} from "@/constants/workflow-actions";

interface WorkflowActionConfirmDialogProps {
  action: WorkflowAction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending?: boolean;
  onConfirm: () => void;
}

/**
 * Reuses the existing ConfirmDialog with standardized copy for Submit,
 * Approve, Reject, and Cancel workflow operations.
 */
export function WorkflowActionConfirmDialog({
  action,
  open,
  onOpenChange,
  isPending = false,
  onConfirm,
}: WorkflowActionConfirmDialogProps) {
  if (!action) {
    return null;
  }

  const copy = ACTION_CONFIRMATION_COPY[action];

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.confirmLabel}
      destructive={copy.destructive}
      isPending={isPending}
      onConfirm={onConfirm}
    />
  );
}
