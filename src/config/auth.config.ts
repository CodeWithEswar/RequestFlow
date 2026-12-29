import "server-only";

import { z } from "zod";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";
import type { AuthMode } from "@/config/auth.public";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const HOSTED_PLATFORM_ENV_VARS = [
  "VERCEL",
  "RAILWAY_ENVIRONMENT",
  "RENDER",
  "FLY_APP_NAME",
  "NETLIFY",
  "AWS_LAMBDA_FUNCTION_NAME",
] as const;

const authEnvSchema = z.object({
  AUTH_MODE: z.enum(["supabase", "demo"]).default("supabase"),
  ENABLE_LOCAL_DEMO_AUTH: z.string().optional(),
  APP_ORIGIN: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
});

export interface ResolvedAuthConfig {
  mode: AuthMode;
  appOrigin: string;
  enableLocalDemoAuth: boolean;
  isHostedEnvironment: boolean;
  isLoopbackOrigin: boolean;
  supabaseUrl?: string;
  supabasePublishableKey?: string;
}

export function isLoopbackUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isHostedPlatform(
  env: Record<string, string | undefined> = process.env
): boolean {
  return HOSTED_PLATFORM_ENV_VARS.some((key) => Boolean(env[key]));
}

export function getAuthConfig(
  env: Record<string, string | undefined> = process.env
): ResolvedAuthConfig {
  const parsed = authEnvSchema.safeParse({
    AUTH_MODE: env.AUTH_MODE || undefined,
    ENABLE_LOCAL_DEMO_AUTH: env.ENABLE_LOCAL_DEMO_AUTH,
    APP_ORIGIN: env.APP_ORIGIN || undefined,
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "Authentication configuration is invalid.",
      500
    );
  }

  const mode = parsed.data.AUTH_MODE;
  const appOrigin = new URL(parsed.data.APP_ORIGIN).origin;
  const enableLocalDemoAuth = parsed.data.ENABLE_LOCAL_DEMO_AUTH === "true";
  const isHostedEnvironment = isHostedPlatform(env);
  const isLoopbackOrigin = isLoopbackUrl(appOrigin);

  if (mode === "demo") {
    if (!enableLocalDemoAuth) {
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        "Local demonstration mode requires ENABLE_LOCAL_DEMO_AUTH=true.",
        500
      );
    }
    if (isHostedEnvironment) {
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        "Local demonstration mode is forbidden in hosted environments.",
        500
      );
    }
    if (!isLoopbackOrigin) {
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        "Local demonstration mode requires a loopback APP_ORIGIN.",
        500
      );
    }

    return {
      mode,
      appOrigin,
      enableLocalDemoAuth: true,
      isHostedEnvironment: false,
      isLoopbackOrigin: true,
    };
  }

  const supabaseUrl = parsed.data.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabasePublishableKey =
    parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "Supabase authentication mode requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      500
    );
  }

  try {
    new URL(supabaseUrl);
  } catch {
    throw new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "NEXT_PUBLIC_SUPABASE_URL must be a valid URL.",
      500
    );
  }

  return {
    mode,
    appOrigin,
    enableLocalDemoAuth: false,
    isHostedEnvironment,
    isLoopbackOrigin,
    supabaseUrl,
    supabasePublishableKey,
  };
}

export function isLocalDemoAllowed(config: ResolvedAuthConfig): boolean {
  return (
    config.mode === "demo" &&
    config.enableLocalDemoAuth &&
    !config.isHostedEnvironment &&
    config.isLoopbackOrigin
  );
}

/**
 * Accepts only same-origin relative paths (prevents open redirects such as
 * `https://evil.com`, `//evil.com`, or `/\evil.com`).
 */
export function validateSafeRedirectPath(
  rawNext: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!rawNext || typeof rawNext !== "string") {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\r") ||
    trimmed.includes("\n")
  ) {
    return fallback;
  }

  try {
    const resolved = new URL(trimmed, "http://placeholder.local");
    if (resolved.origin !== "http://placeholder.local") {
      return fallback;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Validates request origin for state-changing authentication endpoints (CSRF defense).
 * Uses the configured trusted APP_ORIGIN (never arbitrary forwarded headers).
 */
export function validateRequestOrigin(
  request: Request,
  config: ResolvedAuthConfig
): boolean {
  const originHeader = request.headers.get("origin");
  const secFetchSite = request.headers.get("sec-fetch-site");

  if (originHeader) {
    try {
      const requestOrigin = new URL(originHeader).origin;
      const trustedOrigin = new URL(config.appOrigin).origin;
      if (requestOrigin === trustedOrigin) {
        return true;
      }
      // In local loopback demo mode, allow localhost <-> 127.0.0.1 on the exact same port & protocol
      if (isLocalDemoAllowed(config)) {
        const reqUrl = new URL(originHeader);
        const trustedUrl = new URL(config.appOrigin);
        if (
          reqUrl.protocol === trustedUrl.protocol &&
          reqUrl.port === trustedUrl.port &&
          LOOPBACK_HOSTS.has(reqUrl.hostname.toLowerCase()) &&
          LOOPBACK_HOSTS.has(trustedUrl.hostname.toLowerCase())
        ) {
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  // Missing Origin: allow only explicit same-origin Fetch Metadata
  if (secFetchSite === "same-origin") {
    return true;
  }

  return false;
}
