import Link from "next/link";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { cn } from "@/lib/utils";

interface AccessDeniedProps {
  title?: string;
  description?: string;
  returnHref?: string;
  returnLabel?: string;
}

export function AccessDenied({
  title = "Access restricted",
  description = "Your current role does not have permission to access this workspace.",
  returnHref = "/dashboard",
  returnLabel = "Return to dashboard",
}: AccessDeniedProps) {
  return (
    <Card
      role="alert"
      className="mx-auto w-full max-w-md shadow-sm"
    >
      <CardHeader className="items-center space-y-3 text-center">
        <Image
          src={ILLUSTRATION_ASSETS.accessDenied}
          alt=""
          aria-hidden="true"
          width={120}
          height={88}
          unoptimized
          className="h-20 w-auto select-none"
        />
        <div className="space-y-1.5">
          <CardTitle className="text-xl font-semibold">{title}</CardTitle>
          <CardDescription className="leading-relaxed">
            {description}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-2">
        <Link
          href={returnHref}
          className={cn(buttonVariants({ className: "min-h-11 w-full gap-2" }))}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} aria-hidden="true" />
          {returnLabel}
        </Link>
      </CardContent>
    </Card>
  );
}
