"use client";

import { useId, useRef, type FormEvent } from "react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldWrapper } from "@/components/forms/field-wrapper";
import { CharacterCounter } from "@/components/forms/character-counter";
import { SubmitButton } from "@/components/forms/submit-button";
import { useCreateRequestForm } from "@/features/requests/hooks/use-create-request-form";
import { REQUEST_LIMITS } from "@/constants/request-limits";
import type { CreateRequestInput } from "@/schemas/request.schema";

interface CreateRequestFormProps {
  onSubmit: (values: CreateRequestInput) => Promise<void>;
  onCancel?: () => void;
}

export function CreateRequestForm({
  onSubmit,
  onCancel,
}: CreateRequestFormProps) {
  const form = useCreateRequestForm();
  const titleId = useId();
  const descriptionId = useId();
  const submissionLock = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const title = useWatch({
    control,
    name: "title",
  });

  const description = useWatch({
    control,
    name: "description",
  });

  async function submit(values: CreateRequestInput) {
    if (submissionLock.current) return;
    submissionLock.current = true;

    try {
      await onSubmit(values);
      reset();
    } catch {
      setError("root.server", {
        type: "server",
        message: "Unable to create your request. Please try again.",
      });
    } finally {
      submissionLock.current = false;
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    void handleSubmit(submit)(event);
  }

  return (
    <form
      noValidate
      onSubmit={handleFormSubmit}
      className="min-w-0 space-y-5"
    >
      <FieldWrapper
        id={titleId}
        label="Request title"
        required
        description="Use a short, descriptive title."
        error={errors.title?.message}
        counter={
          <CharacterCounter
            value={title?.length ?? 0}
            max={REQUEST_LIMITS.TITLE_MAX_LENGTH}
          />
        }
      >
        <Input
          id={titleId}
          className="min-h-11 text-base sm:text-sm"
          placeholder="e.g. Development equipment"
          maxLength={REQUEST_LIMITS.TITLE_MAX_LENGTH}
          aria-required="true"
          aria-invalid={!!errors.title}
          aria-describedby={
            errors.title ? `${titleId}-error` : `${titleId}-description`
          }
          readOnly={isSubmitting}
          {...register("title")}
        />
      </FieldWrapper>

      <FieldWrapper
        id={descriptionId}
        label="Description"
        required
        description="Explain what you need and why."
        error={errors.description?.message}
        counter={
          <CharacterCounter
            value={description?.length ?? 0}
            max={REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH}
          />
        }
      >
        <Textarea
          id={descriptionId}
          placeholder="Provide your request details..."
          maxLength={REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH}
          rows={5}
          className="min-h-32 resize-y text-base sm:text-sm"
          aria-required="true"
          aria-invalid={!!errors.description}
          aria-describedby={
            errors.description
              ? `${descriptionId}-error`
              : `${descriptionId}-description`
          }
          readOnly={isSubmitting}
          {...register("description")}
        />
      </FieldWrapper>

      <div className="rounded-lg border bg-muted/40 p-4">
        <p className="text-sm font-medium">Saved as draft</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Your request will not be sent for review until you submit it.
        </p>
      </div>

      {errors.root?.server && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {errors.root.server.message}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}

        <SubmitButton
          className="min-h-11 w-full sm:w-auto"
          isPending={isSubmitting}
          pendingLabel="Creating draft..."
        >
          Create draft
        </SubmitButton>
      </div>
    </form>
  );
}
