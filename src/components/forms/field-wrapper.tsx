import type { ReactNode } from "react";

interface FieldWrapperProps {
  id: string;
  label: string;
  required?: boolean;
  description?: string;
  error?: string;
  counter?: ReactNode;
  children: ReactNode;
}

export function FieldWrapper({
  id,
  label,
  required = false,
  description,
  error,
  counter,
  children,
}: FieldWrapperProps) {
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-destructive">
              *
            </span>
          )}
        </label>
        {counter}
      </div>

      {children}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-destructive"
        >
          {error}
        </p>
      ) : description ? (
        <p
          id={`${id}-description`}
          className="text-xs leading-relaxed text-muted-foreground"
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
