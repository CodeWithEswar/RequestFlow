import { z } from "zod";
import {
  assertWorkspaceEnabled,
  getWorkspaceConfig,
  validateWorkspaceOrigin,
} from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { signOutCurrentUser } from "@/server/auth/current-user";
import { setWorkspacePreferenceCookie } from "@/server/workspace/workspace-cookie";
import { errorResponse, successResponse } from "@/server/errors/api-response";
import { AppError } from "@/server/errors/app-error";

const switchWorkspaceSchema = z
  .object({
    workspace: z.enum(["cloud", "local"]),
  })
  .strict();

export async function POST(request: Request) {
  try {
    const config = getWorkspaceConfig();
    if (!validateWorkspaceOrigin(request, config)) {
      throw new AppError(
        ERROR_CODES.FORBIDDEN,
        "Invalid request origin.",
        403
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Invalid JSON payload.",
        400
      );
    }

    const parsed = switchWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Select a valid workspace.",
        400
      );
    }

    assertWorkspaceEnabled(parsed.data.workspace, config);

    // Sign out any existing session before switching so sessions never cross workspaces.
    await signOutCurrentUser();

    const redirectTo =
      parsed.data.workspace === "cloud" ? "/login/cloud" : "/login/local";
    const response = successResponse(
      { workspace: parsed.data.workspace, redirectTo },
      200
    );
    response.headers.set("Cache-Control", "no-store, private");
    setWorkspacePreferenceCookie(
      response,
      parsed.data.workspace,
      config.appOrigin
    );
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }
}
