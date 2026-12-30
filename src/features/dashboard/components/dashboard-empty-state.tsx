import Link from "next/link";
import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { cn } from "@/lib/utils";

interface DashboardEmptyStateProps {
  role: UserRole;
  cta?: React.ReactNode;
}

export function DashboardEmptyState({ role, cta }: DashboardEmptyStateProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 py-10 text-center">
      <Image
        src={
          isReviewer
            ? ILLUSTRATION_ASSETS.emptyReview
            : ILLUSTRATION_ASSETS.emptyRequests
        }
        alt=""
        aria-hidden="true"
        width={132}
        height={96}
        unoptimized
        className="mb-3 h-22 w-auto select-none"
      />
      <h2 className="text-base font-semibold">
        {isReviewer
          ? "No requests waiting for review"
          : "Create your first request"}
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        {isReviewer
          ? "Submitted requests and resolved review decisions will populate this dashboard automatically."
          : "Start with a draft request to track workflow progress, approvals, and activity analytics here."}
      </p>
      <div className="mt-5">
        {cta ?? (
          <Link
            href={isReviewer ? "/review" : "/requests/new"}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            {isReviewer ? "Open review queue" : "Get started"}
          </Link>
        )}
      </div>
    </div>
  );
}
