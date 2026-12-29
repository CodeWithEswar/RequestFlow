import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/current-user";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";

async function AuthGate({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return <>{children}</>;
}

export default function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-background">
          <PageContainer className="space-y-6">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </PageContainer>
        </main>
      }
    >
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
