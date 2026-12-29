import { Suspense } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { PageContainer } from "@/components/layout";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const ERROR_MESSAGES: Record<string, { title: string; description: string }> = {
  cancelled: {
    title: "Sign-in cancelled",
    description:
      "You cancelled the Google sign-in process. You can try again whenever you're ready.",
  },
  missing_code: {
    title: "Invalid sign-in link",
    description:
      "The authentication callback was missing a required verification code. Please start sign-in again.",
  },
  exchange_failed: {
    title: "Verification failed",
    description:
      "We could not complete the sign-in exchange with the identity provider. Please try again.",
  },
  identity_missing: {
    title: "Account details incomplete",
    description:
      "Your verified account did not include a required email address. Please try another Google account.",
  },
  identity_conflict: {
    title: "Account conflict",
    description:
      "An existing local account uses this email and cannot be automatically linked for security reasons.",
  },
  sync_failed: {
    title: "Unable to prepare your workspace",
    description:
      "Your identity was verified, but we could not synchronize your local account right now. Please retry.",
  },
  mode_unavailable: {
    title: "Google sign-in unavailable",
    description:
      "Google OAuth is not active in the current server authentication mode.",
  },
  configuration: {
    title: "Authentication unavailable",
    description:
      "The application authentication configuration is incomplete. Please contact the administrator.",
  },
};

const DEFAULT_ERROR = {
  title: "Sign-in could not be completed",
  description:
    "An unexpected issue occurred during authentication. Please return to sign in and try again.",
};

interface AuthErrorPageProps {
  searchParams: Promise<{ reason?: string }>;
}

async function AuthErrorContent({ searchParams }: AuthErrorPageProps) {
  const params = await searchParams;
  const info =
    (params.reason && ERROR_MESSAGES[params.reason]) || DEFAULT_ERROR;

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="items-center space-y-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <HugeiconsIcon
            icon={AlertCircleIcon}
            size={24}
            aria-hidden="true"
          />
        </div>
        <div className="space-y-1.5">
          <CardTitle className="text-xl font-semibold">{info.title}</CardTitle>
          <CardDescription className="leading-relaxed">
            {info.description}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-2">
        <Link
          href="/login"
          className={cn(buttonVariants({ className: "min-h-11 w-full gap-2" }))}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} aria-hidden="true" />
          Return to sign in
        </Link>
      </CardContent>
    </Card>
  );
}

export default function AuthErrorPage({ searchParams }: AuthErrorPageProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh flex-col bg-background"
    >
      <div className="flex justify-end p-4 sm:p-6">
        <ThemeSwitcher />
      </div>

      <PageContainer
        size="compact"
        className="flex flex-1 items-center justify-center"
      >
        <Suspense
          fallback={
            <div className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-6">
              <Skeleton className="mx-auto size-12 rounded-xl" />
              <Skeleton className="mx-auto h-6 w-48" />
              <Skeleton className="h-11 w-full" />
            </div>
          }
        >
          <AuthErrorContent searchParams={searchParams} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
