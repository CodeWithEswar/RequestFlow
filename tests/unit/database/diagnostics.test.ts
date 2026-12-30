import { describe, expect, it } from "vitest";
import { getSystemDiagnostics } from "@/server/database/diagnostics";
import { isPostgresUrl } from "@/config/workspace.config";

describe("System diagnostics & PostgreSQL URL validation", () => {
  it("validates strictly postgres:// and postgresql:// URLs", () => {
    expect(isPostgresUrl("postgresql://user:pass@host:5432/db")).toBe(true);
    expect(isPostgresUrl("postgres://user:pass@host:6543/db?pgbouncer=true")).toBe(
      true
    );
    expect(isPostgresUrl("file:./requestflow.db")).toBe(false);
    expect(isPostgresUrl("http://localhost:5432")).toBe(false);
    expect(isPostgresUrl("")).toBe(false);
    expect(isPostgresUrl(undefined)).toBe(false);
  });

  it("reports Cloud PostgreSQL honestly as not_configured when absent without leaking secrets", async () => {
    const prev = process.env.CLOUD_DATABASE_URL;
    const prevSbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevSbKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    delete process.env.CLOUD_DATABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    try {
      const snapshot = await getSystemDiagnostics();
      expect(snapshot.cloudDatabase.state).toBe("not_configured");
      expect(snapshot.cloudMigrations.state).toBe("not_configured");
      expect(snapshot.supabaseAuth.state).toBe("not_configured");
      expect(snapshot.workflowEngine.state).toBe("connected");
      expect(["connected", "migration_required", "unavailable"]).toContain(
        snapshot.localDatabase.state
      );
      expect(JSON.stringify(snapshot)).not.toMatch(/password|secret|sb_/i);
    } finally {
      if (prev !== undefined) process.env.CLOUD_DATABASE_URL = prev;
      if (prevSbUrl !== undefined)
        process.env.NEXT_PUBLIC_SUPABASE_URL = prevSbUrl;
      if (prevSbKey !== undefined)
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevSbKey;
    }
  });
});
