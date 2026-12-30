"use client";

import { Button } from "@/components/ui/button";
import { useGoogleSignIn } from "@/features/auth/hooks/use-auth";

function GoogleMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.12 7.12 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  nextPath?: string;
}

export function GoogleSignInButton({ nextPath }: GoogleSignInButtonProps) {
  const googleSignIn = useGoogleSignIn();
  const busy = googleSignIn.isPending || googleSignIn.isSuccess;

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-full rounded-[11px] whitespace-normal h-auto py-2 gap-2.5 bg-background text-sm font-medium"
        disabled={busy}
        aria-busy={busy}
        aria-live="polite"
        onClick={() => googleSignIn.mutate({ nextPath })}
      >
        {busy ? (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
        ) : (
          <GoogleMark />
        )}
        {busy
          ? "Redirecting to Google..."
          : "Continue with Google"}
      </Button>

      {googleSignIn.isError && (
        <p role="alert" className="text-center text-xs text-destructive">
          {googleSignIn.error.message}
        </p>
      )}
    </div>
  );
}
