import "server-only";

import { z } from "zod";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";
import { isHostedPlatform, isLoopbackUrl } from "@/config/auth.config";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const workspaceEnvSchema = z.object({
  ENABLE_CLOUD_WORKSPACE: z.string().optional(),
  ENABLE_LOCAL_WORKSPACE: z.string().optional(),
  ENABLE_LOCAL_DEMO_AUTH: z.string().optional(),
  CLOUD_DATABASE_URL: z.string().optional(),
  CLOUD_DIRECT_URL: z.string().optional(),
  LOCAL_DATABASE_URL: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  APP_ORIGIN: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
});

export interface ResolvedWorkspaceConfig {
  appOrigin: string;
  isHostedEnvironment: boolean;
  isLoopbackOrigin: boolean;
  cloudDatabaseUrl?: string;
  cloudDirectUrl?: string;
  localDatabaseUrl: string;
  supabaseUrl?: string;
  supabasePublishableKey?: string;
  availability: WorkspaceAvailability;
}

function hasValidUrl(raw: string | undefined): raw is string {
  if (!raw || !raw.trim()) return false;
  try {
    new URL(raw.trim());
    return true;
  } catch {
    return false;
  }
}

export function isPostgresUrl(raw: string | undefined): raw is string {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return (
      parsed.protocol === "postgres:" || parsed.protocol === "postgresql:"
    );
  } catch {
    return false;
  }
}

export function getWorkspaceConfig(
  env: Record<string, string | undefined> = process.env
): ResolvedWorkspaceConfig {
  const parsed = workspaceEnvSchema.safeParse({
    ENABLE_CLOUD_WORKSPACE: env.ENABLE_CLOUD_WORKSPACE,
    ENABLE_LOCAL_WORKSPACE: env.ENABLE_LOCAL_WORKSPACE,
    ENABLE_LOCAL_DEMO_AUTH: env.ENABLE_LOCAL_DEMO_AUTH,
    CLOUD_DATABASE_URL: env.CLOUD_DATABASE_URL,
    CLOUD_DIRECT_URL: env.CLOUD_DIRECT_URL,
    LOCAL_DATABASE_URL: env.LOCAL_DATABASE_URL,
    DATABASE_URL: env.DATABASE_URL,
    APP_ORIGIN: env.APP_ORIGIN || undefined,
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "Workspace configuration is invalid.",
      500
    );
  }

  const appOrigin = new URL(parsed.data.APP_ORIGIN).origin;
  const isHostedEnvironment = isHostedPlatform(env);
  const isLoopbackOrigin = isLoopbackUrl(appOrigin);

  const supabaseUrl = parsed.data.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabasePublishableKey =
    parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  const rawCloudDbUrl = parsed.data.CLOUD_DATABASE_URL?.trim();
  const rawCloudDirectUrl = parsed.data.CLOUD_DIRECT_URL?.trim();

  // Never silently fall back from Cloud PostgreSQL to Local SQLite!
  const hasCloudPostgresUrl = isPostgresUrl(rawCloudDbUrl);

  const cloudExplicitlyDisabled = parsed.data.ENABLE_CLOUD_WORKSPACE === "false";
  const hasSupabaseConfig =
    hasValidUrl(supabaseUrl) && Boolean(supabasePublishableKey);

  const cloudAvailability = cloudExplicitlyDisabled
    ? {
        enabled: false,
        reason: "Cloud Workspace is disabled on this server.",
      }
    : !hasSupabaseConfig
      ? {
          enabled: false,
          reason: "Cloud authentication (Supabase) is not configured yet.",
        }
      : !hasCloudPostgresUrl
        ? {
            enabled: false,
            reason:
              "Cloud PostgreSQL (CLOUD_DATABASE_URL) is not configured yet.",
          }
        : { enabled: true };

  // Local workspace availability (fail closed on hosted deployments / non-loopback)
  const localExplicitlyDisabled =
    parsed.data.ENABLE_LOCAL_WORKSPACE === "false" ||
    parsed.data.ENABLE_LOCAL_DEMO_AUTH === "false";

  const localAvailability = isHostedEnvironment
    ? {
        enabled: false,
        reason:
          "Local Workspace is unavailable on publicly hosted deployments.",
      }
    : !isLoopbackOrigin
      ? {
          enabled: false,
          reason: "Local Workspace is restricted to local loopback evaluation.",
        }
      : localExplicitlyDisabled
        ? {
            enabled: false,
            reason: "Local Workspace is disabled on this server.",
          }
        : { enabled: true };

  const localDatabaseUrl =
    parsed.data.LOCAL_DATABASE_URL?.trim() || "file:./requestflow-demo.db";

  return {
    appOrigin,
    isHostedEnvironment,
    isLoopbackOrigin,
    cloudDatabaseUrl: hasCloudPostgresUrl ? rawCloudDbUrl : undefined,
    cloudDirectUrl: isPostgresUrl(rawCloudDirectUrl)
      ? rawCloudDirectUrl
      : undefined,
    localDatabaseUrl,
    supabaseUrl: hasSupabaseConfig ? supabaseUrl : undefined,
    supabasePublishableKey: hasSupabaseConfig
      ? supabasePublishableKey
      : undefined,
    availability: {
      cloud: cloudAvailability,
      local: localAvailability,
    },
  };
}

export function validateWorkspaceType(
  raw: string | null | undefined
): WorkspaceType | null {
  if (raw === "cloud" || raw === "local") {
    return raw;
  }
  return null;
}

export function isWorkspaceEnabled(
  workspace: WorkspaceType,
  config: ResolvedWorkspaceConfig
): boolean {
  return config.availability[workspace].enabled;
}

export function assertWorkspaceEnabled(
  workspace: WorkspaceType,
  config: ResolvedWorkspaceConfig
): void {
  const status = config.availability[workspace];
  if (!status.enabled) {
    throw new AppError(
      ERROR_CODES.FORBIDDEN,
      status.reason ??
        `${workspace === "cloud" ? "Cloud" : "Local"} Workspace is unavailable.`,
      403
    );
  }
}

export function validateWorkspaceOrigin(
  request: Request,
  config: ResolvedWorkspaceConfig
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
      if (!config.isHostedEnvironment && config.isLoopbackOrigin) {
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

  return secFetchSite === "same-origin";
}
