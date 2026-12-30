import { describe, expect, it } from "vitest";
import {
  getFlatNavigationForRole,
  getNavItemCount,
  getNavigationForRole,
  getQuickActionsForRole,
  getRequestDetailHref,
  isNavItemActive,
  resolveBreadcrumbs,
} from "@/config/navigation.config";
import { getInitials, isAllowedAvatarUrl } from "@/lib/avatar";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import type { DashboardSummary } from "@/server/services/dashboard.service";

describe("navigation registry", () => {
  it("returns Creator-only destinations without Reviewer routes", () => {
    const groups = getNavigationForRole(USER_ROLES.CREATOR);
    const ids = groups.flatMap((g) => g.items.map((item) => item.id));

    expect(ids).toEqual([
      "overview",
      "my-requests",
      "drafts",
      "submitted",
      "activity",
      "profile",
      "settings",
    ]);
    expect(ids).not.toContain("review-queue");
    expect(ids).not.toContain("approved");
    expect(ids).not.toContain("rejected");
  });

  it("returns Reviewer-only destinations without Creator routes", () => {
    const items = getFlatNavigationForRole(USER_ROLES.REVIEWER);
    const ids = items.map((item) => item.id);

    expect(ids).toEqual([
      "overview",
      "review-queue",
      "approved",
      "rejected",
      "decision-history",
      "activity",
      "profile",
      "settings",
    ]);
    expect(ids).not.toContain("my-requests");
    expect(ids).not.toContain("drafts");
    expect(ids).not.toContain("submitted");
  });

  it("denies navigation and quick actions by default for missing or unknown roles", () => {
    expect(getNavigationForRole(null)).toEqual([]);
    expect(getNavigationForRole(undefined)).toEqual([]);
    expect(getNavigationForRole("Admin" as unknown as UserRole)).toEqual([]);
    expect(getQuickActionsForRole(null)).toEqual([]);
    expect(getQuickActionsForRole("Admin" as unknown as UserRole)).toEqual([]);
  });

  it("links both roles to their profile from the account section", () => {
    for (const role of [USER_ROLES.CREATOR, USER_ROLES.REVIEWER]) {
      const profile = getFlatNavigationForRole(role).find(item => item.id === "profile");
      expect(profile).toMatchObject({ group: "account", href: "/profile", exact: true });
    }
    expect(resolveBreadcrumbs("/profile")).toEqual([
      { label: "Overview", href: "/dashboard" },
      { label: "Profile" },
    ]);
  });

  it("filters quick actions by role and RBAC permission", () => {
    const creatorActions = getQuickActionsForRole(USER_ROLES.CREATOR).map(
      (a) => a.id
    );
    const reviewerActions = getQuickActionsForRole(USER_ROLES.REVIEWER).map(
      (a) => a.id
    );

    expect(creatorActions).toContain("new-request");
    expect(creatorActions).not.toContain("open-review-queue");
    expect(reviewerActions).toContain("open-review-queue");
    expect(reviewerActions).not.toContain("new-request");
  });
});

describe("active route matching", () => {
  it("distinguishes base collection routes from status-filtered routes", () => {
    const allRequests = { href: "/requests", exact: true };
    const drafts = { href: "/requests?status=Draft" };
    const submitted = { href: "/requests?status=Submitted" };

    expect(isNavItemActive(allRequests, "/requests", null)).toBe(true);
    expect(isNavItemActive(drafts, "/requests", null)).toBe(false);

    expect(isNavItemActive(allRequests, "/requests", "Draft")).toBe(false);
    expect(isNavItemActive(drafts, "/requests", "Draft")).toBe(true);
    expect(isNavItemActive(submitted, "/requests", "Draft")).toBe(false);

    // Detail routes highlight the parent collection item.
    expect(isNavItemActive(allRequests, "/requests/req-123", null)).toBe(true);
    expect(isNavItemActive(drafts, "/requests/req-123", null)).toBe(false);
  });

  it("matches exact routes without bleeding across siblings", () => {
    const overview = { href: "/dashboard", exact: true };
    const settings = { href: "/settings", exact: true };

    expect(isNavItemActive(overview, "/dashboard", null)).toBe(true);
    expect(isNavItemActive(overview, "/settings", null)).toBe(false);
    expect(isNavItemActive(settings, "/settings", null)).toBe(true);
  });
});

describe("breadcrumb resolution", () => {
  it("resolves metadata-driven trails without exposing raw dynamic IDs", () => {
    expect(resolveBreadcrumbs("/dashboard")).toEqual([{ label: "Overview" }]);

    expect(resolveBreadcrumbs("/requests/secret-cuid-12345")).toEqual([
      { label: "Overview", href: "/dashboard" },
      { label: "My requests", href: "/requests" },
      { label: "Request details", href: undefined },
    ]);

    expect(resolveBreadcrumbs("/review/req-99")).toEqual([
      { label: "Overview", href: "/dashboard" },
      { label: "Review queue", href: "/review" },
      { label: "Review request", href: undefined },
    ]);
  });

  it("appends human-readable status labels for filtered collections", () => {
    expect(resolveBreadcrumbs("/requests", "Draft")).toEqual([
      { label: "Overview", href: "/dashboard" },
      { label: "My requests", href: "/requests" },
      { label: "Drafts" },
    ]);
    expect(resolveBreadcrumbs("/review", "Approved")).toEqual([
      { label: "Overview", href: "/dashboard" },
      { label: "Review queue", href: "/review" },
      { label: "Approved" },
    ]);
  });

  it("falls back safely for unknown routes", () => {
    expect(resolveBreadcrumbs("/unknown/path")).toEqual([
      { label: "Overview", href: "/dashboard" },
    ]);
  });
});

describe("navigation counts and helpers", () => {
  it("returns undefined while summary is loading (prevents zero flash)", () => {
    expect(getNavItemCount("creatorTotal", undefined)).toBeUndefined();
    expect(getNavItemCount("reviewerPending", undefined)).toBeUndefined();
  });

  it("maps Creator and Reviewer counts accurately", () => {
    const creatorSummary: DashboardSummary = {
      role: "Creator",
      workspace: "local",
      total: 5,
      byStatus: {
        Draft: 2,
        Submitted: 1,
        Approved: 1,
        Rejected: 1,
        Cancelled: 0,
      },
    };
    const reviewerSummary: DashboardSummary = {
      role: "Reviewer",
      workspace: "local",
      pendingReview: 3,
      visibleTotal: 9,
      byStatus: {
        Submitted: 3,
        Approved: 4,
        Rejected: 2,
        Cancelled: 0,
      },
      myDecisions: { approved: 2, rejected: 1 },
    };

    expect(getNavItemCount("creatorTotal", creatorSummary)).toBe(5);
    expect(getNavItemCount("creatorDraft", creatorSummary)).toBe(2);
    expect(getNavItemCount("creatorSubmitted", creatorSummary)).toBe(1);
    expect(getNavItemCount("reviewerPending", creatorSummary)).toBeUndefined();

    expect(getNavItemCount("reviewerPending", reviewerSummary)).toBe(3);
    expect(getNavItemCount("reviewerApproved", reviewerSummary)).toBe(4);
    expect(getNavItemCount("reviewerRejected", reviewerSummary)).toBe(2);
    expect(getNavItemCount("creatorTotal", reviewerSummary)).toBeUndefined();
  });

  it("builds role-appropriate detail URLs with encoding", () => {
    expect(getRequestDetailHref(USER_ROLES.CREATOR, "req-1")).toBe(
      "/requests/req-1"
    );
    expect(getRequestDetailHref(USER_ROLES.REVIEWER, "req-1")).toBe(
      "/review/req-1"
    );
    expect(getRequestDetailHref(USER_ROLES.CREATOR, "a/b")).toBe(
      "/requests/a%2Fb"
    );
  });
});

describe("avatar helpers", () => {
  it("computes initials safely", () => {
    expect(getInitials("Demo Creator")).toBe("DC");
    expect(getInitials("Alice")).toBe("AL");
    expect(getInitials("  ")).toBe("RF");
  });

  it("allows only HTTPS Google avatar URLs", () => {
    expect(
      isAllowedAvatarUrl("https://lh3.googleusercontent.com/a/avatar")
    ).toBe(true);
    expect(
      isAllowedAvatarUrl("http://lh3.googleusercontent.com/a/avatar")
    ).toBe(false);
    expect(isAllowedAvatarUrl("https://evil.example.com/a.png")).toBe(false);
    expect(isAllowedAvatarUrl(null)).toBe(false);
  });
});
