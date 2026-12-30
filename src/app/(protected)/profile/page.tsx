import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Settings01Icon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { RoleBadge } from "@/components/shared/role-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { USER_ROLES } from "@/constants/roles";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";

export const metadata: Metadata = {
  title: "Profile",
};

const creatorLinks = [
  { href: "/requests/new", icon: "createRequest", title: "New request", detail: "Start a draft for review." },
  { href: "/requests", icon: "requests", title: "My requests", detail: "Edit drafts and track decisions." },
] as const;

const reviewerLinks = [
  { href: "/review", icon: "reviewQueue", title: "Review queue", detail: "Approve or reject submitted requests." },
  { href: "/review/history", icon: "workflowHistory", title: "Decision history", detail: "Revisit approvals and rejections." },
] as const;

function ProfileCover() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 500 100"
      preserveAspectRatio="none"
      className="h-20 w-full bg-linear-to-br from-sky-200 via-blue-300 to-indigo-400 text-white sm:h-24 dark:from-slate-900 dark:via-blue-950 dark:to-indigo-700"
    >
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          d={`M-10 ${24 + i * 6} C140 ${-70 + i * 9} 220 ${175 - i * 6} 330 ${70 - i * 3} S470 ${-12 + i * 6} 520 ${8 + i * 6}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.12 + i * 0.016}
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

async function ProfileContent() {
  const context = await resolveWorkspaceContext();
  if (!context) redirect("/workspace");

  const { user, workspace } = context;
  const cloud = workspace === "cloud";
  const links = [
    ...(user.role === USER_ROLES.REVIEWER ? reviewerLinks : creatorLinks),
    { href: "/activity", icon: "activity", title: "Activity", detail: "Search the workflow timeline." },
  ] as const;

  return (
    <PageContainer className="@container space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        icon={<HugeiconsIcon icon={UserCircleIcon} size={18} aria-hidden="true" />}
        title="Profile"
        description="Your account and access in this workspace."
        actions={
          <Link href="/settings" className={buttonVariants({ variant: "outline", className: "rounded-lg" })}>
            <HugeiconsIcon icon={Settings01Icon} size={16} aria-hidden="true" />
            Settings
          </Link>
        }
      />
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @5xl:gap-5">
        <Card size="sm" className="gap-0 rounded-xl pt-0">
          <ProfileCover />
          <CardContent className="relative -mt-8 sm:-mt-10 sm:px-6">
            <div className="flex items-end justify-between gap-3">
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="xl"
                className="bg-indigo-100 text-indigo-900 ring-4 ring-card dark:bg-indigo-950 dark:text-indigo-100"
              />
              <RoleBadge role={user.role} />
            </div>
            <h2 className="mt-3 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
              {user.name}
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground [overflow-wrap:anywhere] sm:text-sm">
              {user.email}
            </p>
            <dl className="mt-4 divide-y border-t text-[13px] sm:mt-5 sm:text-sm">
              <div className="flex items-center justify-between gap-2 py-3">
                <dt className="text-muted-foreground">Signed in with</dt>
                <dd className="font-medium">{user.authSource === "demo" ? "Demo account" : "Google"}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 sm:pb-1">
                <dt className="text-muted-foreground">Workspace</dt>
                <dd className="flex items-center gap-1.5 font-medium">
                  <AppIcon name={cloud ? "cloudWorkspace" : "localWorkspace"} size={17} />
                  {cloud ? "Cloud" : "Local"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-2 rounded-xl sm:py-5">
          <h2 className="px-4 text-base font-semibold tracking-tight sm:px-6">Workspace access</h2>
          <ul className="grid flex-1 divide-y px-2 sm:px-4">
            {links.map(({ href, icon, title, detail }) => (
              <li key={href} className="flex">
                <Link
                  href={href}
                  className="group my-0.5 flex flex-1 items-center gap-3 rounded-lg px-2 py-2.5 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:py-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-background/60">
                    <AppIcon name={icon} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{title}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground sm:text-[13px]">{detail}</span>
                  </span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} aria-hidden="true" className="text-muted-foreground group-hover:text-foreground" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t px-4 pt-3 sm:px-6 sm:pt-4">
            <Link href="/workspace" className={buttonVariants({ variant: "outline", className: "w-full rounded-lg" })}>
              <AppIcon name="workspaceSwitch" size={16} />
              Change workspace
            </Link>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <PageContainer className="space-y-4">
        <Skeleton className="h-12 w-40 motion-reduce:animate-none" />
        <Skeleton className="h-80 rounded-xl motion-reduce:animate-none" />
      </PageContainer>
    }>
      <ProfileContent />
    </Suspense>
  );
}
