import "server-only";

import { NextResponse } from "next/server";
import { AppError } from "./app-error";

import type {
  ApiSuccess,
  ApiError,
} from "@/types/api";

export function successResponse<T>(
  data: T,
  status = 200
) {
  return NextResponse.json<ApiSuccess<T>>(
    {
      success: true,
      data,
    },
    { status }
  );
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json<ApiError>(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      { status: error.statusCode }
    );
  }

  console.error("Unexpected server error:", error);

  return NextResponse.json<ApiError>(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
      },
    },
    { status: 500 }
  );
}