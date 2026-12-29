import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = ComponentProps<typeof Button> & {
  isPending?: boolean;
  pendingLabel?: string;
};

export function SubmitButton({
  isPending = false,
  pendingLabel = "Processing...",
  disabled,
  children,
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || isPending}
      aria-busy={isPending}
    >
      {isPending && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      )}
      {isPending ? pendingLabel : children}
    </Button>
  );
}
