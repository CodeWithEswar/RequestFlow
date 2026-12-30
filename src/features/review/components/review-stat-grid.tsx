import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { ReviewerDashboardSummary } from "@/server/services/dashboard.service";

interface ReviewStatGridProps {
  summary?: ReviewerDashboardSummary;
  history?: boolean;
}

export function ReviewStatGrid({ summary, history = false }: ReviewStatGridProps) {
  const base = history ? "/review/history?decision=" : "/review?status=";
  const metrics = [
    history
      ? {
          label: "Total decisions", short: "Total", href: "/review/history",
          value: summary && summary.byStatus.Approved + summary.byStatus.Rejected,
        }
      : {
          label: "Pending review", short: "Pending", href: "/review",
          value: summary?.pendingReview,
        },
    { label: "Approved", href: base + "Approved", value: summary?.byStatus.Approved },
    { label: "Rejected", href: base + "Rejected", value: summary?.byStatus.Rejected },
    {
      label: "My decisions", short: "Mine", href: "/review/history?scope=mine",
      value: summary && summary.myDecisions.approved + summary.myDecisions.rejected,
    },
  ];

  return (
    <Card size="sm" className="rounded-xl py-0">
      <nav className="grid grid-cols-4 divide-x" aria-label="Review totals">
        {metrics.map(({ label, short, href, value }) => (
          <Link
            key={label}
            href={href}
            className="flex min-w-0 flex-col items-center gap-0.5 py-3 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:gap-1 sm:py-4"
          >
            <span className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
              {value ?? "—"}
            </span>
            <span className="text-[11px] font-medium text-muted-foreground min-[360px]:text-xs sm:text-sm">
              <span className="sm:hidden">{short ?? label}</span>
              <span className="hidden sm:inline">{label}</span>
            </span>
          </Link>
        ))}
      </nav>
    </Card>
  );
}
