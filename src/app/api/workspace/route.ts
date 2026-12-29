import { cookies } from "next/headers";
import { z } from "zod";
import {
  assertWorkspaceEnabled,
  getWorkspaceConfig,
  validateWorkspaceOrigin,
} from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import {
  readWorkspacePreference,
  setWorkspacePreferenceCookie,
} from "@/server/workspace/workspace-cookie";
import { WORKSPACE_COOKIE_NAME } from "@/types/workspace";
import { errorResponse, successResponse } from "@/server/errors/api-response";
import { AppError } from "@/server/errors/app-error";

const workspaceSelectionSchema = z
  .object({
    workspace: z.enum(["cloud", "local"]),
  })
  .strict();

export async function GET() {
  try {
    const config = getWorkspaceConfig();
    const cookieStore = await cookies();
    const selectedWorkspace = readWorkspacePreference(
      cookieStore.get(WORKSPACE_COOKIE_NAME)?.value
    );

    const response = successResponse(
      { availability: config.availability, selectedWorkspace },
      200
    );
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }
}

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

    const parsed = workspaceSelectionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Select a valid workspace.",
        400
      );
    }

    assertWorkspaceEnabled(parsed.data.workspace, config);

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
