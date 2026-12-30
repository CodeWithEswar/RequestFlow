import { describe, expect, it } from "vitest";
import {
  assertWorkspaceEnabled,
  getWorkspaceConfig,
  isWorkspaceEnabled,
  validateWorkspaceOrigin,
  validateWorkspaceType,
} from "@/config/workspace.config";
import { isSessionBoundToWorkspace } from "@/server/workspace/workspace-policy";
import { createWorkspaceQueryKey } from "@/features/workspace/hooks/use-workspace";

describe("Workspace configuration and binding policies", () => {
  it("enables both workspaces locally when Supabase auth AND Cloud PostgreSQL URL are present", () => {
    const cfg = getWorkspaceConfig({
      APP_ORIGIN: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      CLOUD_DATABASE_URL:
        "postgresql://postgres:secret@db.example.supabase.co:5432/postgres",
    });

    expect(isWorkspaceEnabled("cloud", cfg)).toBe(true);
    expect(isWorkspaceEnabled("local", cfg)).toBe(true);
    expect(cfg.cloudDatabaseUrl).toBe(
      "postgresql://postgres:secret@db.example.supabase.co:5432/postgres"
    );
    expect(cfg.localDatabaseUrl).toBe("file:./requestflow-demo.db");
  });

  it("disables Cloud gracefully when CLOUD_DATABASE_URL is missing or non-PostgreSQL (never falls back to SQLite)", () => {
    const missingDb = getWorkspaceConfig({
      APP_ORIGIN: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    });
    expect(isWorkspaceEnabled("cloud", missingDb)).toBe(false);
    expect(isWorkspaceEnabled("local", missingDb)).toBe(true);
    expect(missingDb.cloudDatabaseUrl).toBeUndefined();

    const sqliteUrl = getWorkspaceConfig({
      APP_ORIGIN: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      CLOUD_DATABASE_URL: "file:./requestflow.db",
    });
    expect(isWorkspaceEnabled("cloud", sqliteUrl)).toBe(false);
    expect(sqliteUrl.cloudDatabaseUrl).toBeUndefined();
  });

  it("disables Cloud gracefully when Supabase env vars are missing while keeping Local enabled", () => {
    const cfg = getWorkspaceConfig({
      APP_ORIGIN: "http://localhost:3000",
    });

    expect(isWorkspaceEnabled("cloud", cfg)).toBe(false);
    expect(isWorkspaceEnabled("local", cfg)).toBe(true);
    expect(() => assertWorkspaceEnabled("cloud", cfg)).toThrow();
  });

  it("disables Local workspace in hosted deployments and non-loopback origins", () => {
    const hosted = getWorkspaceConfig({
      APP_ORIGIN: "https://requestflow.example.com",
      ENABLE_LOCAL_WORKSPACE: "true",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      CLOUD_DATABASE_URL:
        "postgresql://postgres:secret@db.example.supabase.co:5432/postgres",
      VERCEL: "1",
    });
    expect(isWorkspaceEnabled("cloud", hosted)).toBe(true);
    expect(isWorkspaceEnabled("local", hosted)).toBe(false);
    expect(() => assertWorkspaceEnabled("local", hosted)).toThrow();

    const nonLoopback = getWorkspaceConfig({
      APP_ORIGIN: "https://staging.example.com",
      ENABLE_LOCAL_WORKSPACE: "true",
    });
    expect(isWorkspaceEnabled("local", nonLoopback)).toBe(false);
  });

  it("validates workspace types strictly and binds sessions to their matching workspace", () => {
    expect(validateWorkspaceType("cloud")).toBe("cloud");
    expect(validateWorkspaceType("local")).toBe("local");
    expect(validateWorkspaceType("admin")).toBeNull();
    expect(validateWorkspaceType(undefined)).toBeNull();

    expect(isSessionBoundToWorkspace("cloud", "supabase")).toBe(true);
    expect(isSessionBoundToWorkspace("cloud", "demo")).toBe(false);
    expect(isSessionBoundToWorkspace("local", "demo")).toBe(true);
    expect(isSessionBoundToWorkspace("local", "supabase")).toBe(false);
  });

  it("enforces origin checks and scopes query keys by workspace and user ID", () => {
    const cfg = getWorkspaceConfig({
      APP_ORIGIN: "http://localhost:3000",
    });

    expect(
      validateWorkspaceOrigin(
        new Request("http://localhost:3000/api/workspace", {
          method: "POST",
          headers: { origin: "http://localhost:3000" },
        }),
        cfg
      )
    ).toBe(true);

    expect(
      validateWorkspaceOrigin(
        new Request("http://localhost:3000/api/workspace", {
          method: "POST",
          headers: { origin: "https://evil.example.com" },
        }),
        cfg
      )
    ).toBe(false);

    const cloudKey = createWorkspaceQueryKey("cloud", "user-1", "requests");
    const localKey = createWorkspaceQueryKey("local", "user-1", "requests");
    expect(cloudKey).not.toEqual(localKey);
  });
});
