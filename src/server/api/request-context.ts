import "server-only";

import { randomUUID } from "node:crypto";
import {
  getWorkspaceConfig,
  validateWorkspaceOrigin,
} from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";
import {
  requireWorkspaceContext,
  type WorkspaceContext,
} from "@/server/workspace/workspace-context";

export interface ApiRequestContext extends WorkspaceContext {
  requestId: string;
}

export async function resolveApiContext(
  request: Request,
  options?: { requireCsrf?: boolean }
): Promise<ApiRequestContext> {
  if (options?.requireCsrf) {
    const config = getWorkspaceConfig();
    if (!validateWorkspaceOrigin(request, config)) {
      throw new AppError(
        ERROR_CODES.FORBIDDEN,
        "Invalid request origin.",
        403
      );
    }
  }

  const workspaceContext = await requireWorkspaceContext();

  return {
    ...workspaceContext,
    requestId: randomUUID(),
  };
}
