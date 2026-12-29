import { NextResponse } from "next/server";
import {
  getWorkspaceConfig,
  validateWorkspaceOrigin,
} from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { signOutCurrentUser } from "@/server/auth/current-user";
import { errorResponse, successResponse } from "@/server/errors/api-response";
import { AppError } from "@/server/errors/app-error";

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

    const result = await signOutCurrentUser();
    const response = successResponse(
      { signedOut: true, redirectTo: result.redirectTo },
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

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: ERROR_CODES.FORBIDDEN,
        message: "Use POST to sign out.",
      },
    },
    {
      status: 405,
      headers: { "Cache-Control": "no-store, private", Allow: "POST" },
    }
  );
}
