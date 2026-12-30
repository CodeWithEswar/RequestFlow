"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { CreateRequestForm } from "@/features/requests/components/create-request-form";
import { useCreateRequest } from "@/features/requests/hooks/use-requests";
import type { CreateRequestInput } from "@/schemas/request.schema";
import { cn } from "@/lib/utils";

export function NewRequestPageClient() {
  const router = useRouter();
  const createRequest = useCreateRequest();

  async function handleCreate(values: CreateRequestInput) {
    const created = await createRequest.mutateAsync(values);
    toast.success("Draft request saved", {
      description: `"${created.title}" is ready to review or submit.`,
    });
    router.push(`/requests/${encodeURIComponent(created.id)}`);
  }

  return (
    <PageContainer className="space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        icon={<AppIcon name="createRequest" size={18} />}
        title="New request"
        description="Start a new approval request saved initially as a Draft."
        actions={
          <Link
            href="/requests"
            className={cn(
              buttonVariants({ variant: "outline", className: "gap-2" })
            )}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} aria-hidden="true" />
            My requests
          </Link>
        }
      />

      <Card className="py-0">
        <CardContent className="p-4 sm:p-6">
          <CreateRequestForm
            onSubmit={handleCreate}
            onCancel={() => router.push("/requests")}
            submitLabel="Save draft"
            pendingLabel="Saving draft..."
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
