"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CreateRequestForm } from "@/features/requests/components/create-request-form";
import type { CreateRequestInput } from "@/schemas/request.schema";

interface CreateRequestDialogProps {
  onCreate: (values: CreateRequestInput) => Promise<void>;
}

export function CreateRequestDialog({ onCreate }: CreateRequestDialogProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleCreate(values: CreateRequestInput) {
    setPending(true);
    try {
      await onCreate(values);
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <span aria-hidden="true">+</span>
        New request
      </Button>

      <Dialog
        open={open}
        disablePointerDismissal={pending}
        onOpenChange={(nextOpen, eventDetails) => {
          if (pending) {
            eventDetails.cancel();
            return;
          }
          setOpen(nextOpen);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
          showCloseButton={!pending}
        >
          <DialogHeader>
            <DialogTitle>Create request</DialogTitle>
            <DialogDescription>
              Provide the details for your new request.
            </DialogDescription>
          </DialogHeader>

          <CreateRequestForm
            onSubmit={handleCreate}
            onCancel={() => {
              if (!pending) setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
