import {
  assertWorkspaceEnabled,
  getWorkspaceConfig,
  validateWorkspaceOrigin,
} from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { getDatabaseForWorkspace } from "@/server/database/database-resolver";
import {
  DEMO_SESSION_COOKIE_NAME,
  createDemoSession,
  demoAccountSchema,
} from "@/server/auth/demo-auth.service";
import { setWorkspacePreferenceCookie } from "@/server/workspace/workspace-cookie";
import { errorResponse, successResponse } from "@/server/errors/api-response";
import { AppError } from "@/server/errors/app-error";

export async function POST(request: Request) {
  try {
    const config = getWorkspaceConfig();
    assertWorkspaceEnabled("local", config);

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

    const parsed = demoAccountSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Select a valid demonstration account.",
        400
      );
    }

    const localDb = getDatabaseForWorkspace("local");
    const { rawToken, expiresAt, user } = await createDemoSession(
      parsed.data.account,
      {
        mode: "demo",
        appOrigin: config.appOrigin,
        enableLocalDemoAuth: true,
        isHostedEnvironment: config.isHostedEnvironment,
        isLoopbackOrigin: config.isLoopbackOrigin,
      },
      localDb
    );

    const response = successResponse({ ...user, workspace: "local" }, 200);
    response.headers.set("Cache-Control", "no-store, private");
    response.cookies.set(DEMO_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: config.appOrigin.startsWith("https://"),
      path: "/",
      expires: expiresAt,
    });
    setWorkspacePreferenceCookie(response, "local", config.appOrigin);

    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }
}
