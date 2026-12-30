import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import {
  DashboardSkeleton,
  DashboardView,
} from "@/features/dashboard/components";

export const metadata: Metadata = {
  title: "Overview",
};

async function DashboardContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  return (
    <DashboardView
      userName={context.user.name}
      role={context.user.role}
      workspace={context.workspace}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
