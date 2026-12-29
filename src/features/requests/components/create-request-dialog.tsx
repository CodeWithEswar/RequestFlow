"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
      <DialogTrigger render={<Button type="button" className="min-h-11 sm:min-h-9" />}>
        <span aria-hidden="true">+</span>
        New request
      </DialogTrigger>

      <DialogContent
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-xl p-4 sm:p-6"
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
  );
}
