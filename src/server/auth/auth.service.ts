import "server-only";

import { getAuthConfig, isLocalDemoAllowed } from "@/config/auth.config";
import type { AuthMode } from "@/config/auth.public";

export function getPublicAuthMode(): {
  mode: AuthMode;
  demoEnabled: boolean;
} {
  const config = getAuthConfig();
  return {
    mode: config.mode,
    demoEnabled: isLocalDemoAllowed(config),
  };
}
