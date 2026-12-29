import { describe, expect, it } from "vitest";
import {
  getAuthConfig,
  isLocalDemoAllowed,
  validateRequestOrigin,
  validateSafeRedirectPath,
} from "@/config/auth.config";

describe("Authentication configuration", () => {
  it("validates supabase mode requires URL and publishable/anon key", () => {
    expect(() =>
      getAuthConfig({
        AUTH_MODE: "supabase",
        APP_ORIGIN: "http://localhost:3000",
      })
    ).toThrow();

    const cfg = getAuthConfig({
      AUTH_MODE: "supabase",
      APP_ORIGIN: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    });

    expect(cfg.mode).toBe("supabase");
    expect(isLocalDemoAllowed(cfg)).toBe(false);

    const legacyAnon = getAuthConfig({
      AUTH_MODE: "supabase",
      APP_ORIGIN: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon_test",
    });
    expect(legacyAnon.supabasePublishableKey).toBe("anon_test");
  });

  it("allows demo mode without Supabase credentials only on explicit local loopback config", () => {
    const cfg = getAuthConfig({
      AUTH_MODE: "demo",
      ENABLE_LOCAL_DEMO_AUTH: "true",
      APP_ORIGIN: "http://localhost:3000",
    });
    expect(cfg.mode).toBe("demo");
    expect(isLocalDemoAllowed(cfg)).toBe(true);
    expect(cfg.supabaseUrl).toBeUndefined();
  });

  it("fails closed when demo mode lacks explicit enable flag, uses non-loopback origin, or runs hosted", () => {
    expect(() =>
      getAuthConfig({
        AUTH_MODE: "demo",
        ENABLE_LOCAL_DEMO_AUTH: "false",
        APP_ORIGIN: "http://localhost:3000",
      })
    ).toThrow();

    expect(() =>
      getAuthConfig({
        AUTH_MODE: "demo",
        ENABLE_LOCAL_DEMO_AUTH: "true",
        APP_ORIGIN: "https://requestflow.example.com",
      })
    ).toThrow();

    expect(() =>
      getAuthConfig({
        AUTH_MODE: "demo",
        ENABLE_LOCAL_DEMO_AUTH: "true",
        APP_ORIGIN: "http://localhost:3000",
        VERCEL: "1",
      })
    ).toThrow();
  });

  it("rejects open redirect targets and allows only same-origin relative paths", () => {
    expect(validateSafeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(validateSafeRedirectPath("/dashboard?tab=mine")).toBe(
      "/dashboard?tab=mine"
    );
    expect(validateSafeRedirectPath("https://evil.example.com")).toBe(
      "/dashboard"
    );
    expect(validateSafeRedirectPath("//evil.example.com/path")).toBe(
      "/dashboard"
    );
    expect(validateSafeRedirectPath("/\\evil.example.com")).toBe("/dashboard");
    expect(validateSafeRedirectPath(null)).toBe("/dashboard");
  });

  it("enforces CSRF origin validation against trusted APP_ORIGIN", () => {
    const demoCfg = getAuthConfig({
      AUTH_MODE: "demo",
      ENABLE_LOCAL_DEMO_AUTH: "true",
      APP_ORIGIN: "http://localhost:3000",
    });

    expect(
      validateRequestOrigin(
        new Request("http://localhost:3000/api/auth/demo", {
          method: "POST",
          headers: { origin: "http://localhost:3000" },
        }),
        demoCfg
      )
    ).toBe(true);

    // Loopback equivalent on same port allowed in local demo mode
    expect(
      validateRequestOrigin(
        new Request("http://127.0.0.1:3000/api/auth/demo", {
          method: "POST",
          headers: { origin: "http://127.0.0.1:3000" },
        }),
        demoCfg
      )
    ).toBe(true);

    expect(
      validateRequestOrigin(
        new Request("http://localhost:3000/api/auth/demo", {
          method: "POST",
          headers: { origin: "https://attacker.example.com" },
        }),
        demoCfg
      )
    ).toBe(false);

    expect(
      validateRequestOrigin(
        new Request("http://localhost:3000/api/auth/demo", {
          method: "POST",
        }),
        demoCfg
      )
    ).toBe(false);

    expect(
      validateRequestOrigin(
        new Request("http://localhost:3000/api/auth/demo", {
          method: "POST",
          headers: { "sec-fetch-site": "same-origin" },
        }),
        demoCfg
      )
    ).toBe(true);
  });
});
