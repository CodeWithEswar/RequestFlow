import "server-only";

import { z, type ZodSchema } from "zod";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

export const MAX_JSON_BODY_BYTES = 65_536; // 64 KB
const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

const emptyObjectSchema = z.object({}).strict();

function extractZodDetails(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of issues) {
    const key =
      issue.path.length > 0 ? issue.path.map(String).join(".") : "body";
    details[key] ??= [];
    details[key]!.push(issue.message);
  }
  return details;
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodSchema<T>,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<T> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Content-Type must be application/json.",
      415
    );
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Request body exceeds the allowed size limit.",
      400
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Unable to read request body.",
      400
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Request body exceeds the allowed size limit.",
      400
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Malformed JSON payload.",
      400
    );
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Please check the submitted fields and try again.",
      400,
      extractZodDetails(parsed.error.issues)
    );
  }

  return parsed.data;
}

/**
 * Allows either an empty request body or an empty JSON object `{}`.
 * Rejects unexpected properties or malformed JSON.
 */
export async function parseEmptyMutationBody(request: Request): Promise<void> {
  const rawText = await request.text();
  if (rawText.trim().length === 0) {
    return;
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Content-Type must be application/json.",
      415
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BODY_BYTES) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Request body exceeds the allowed size limit.",
      400
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Malformed JSON payload.",
      400
    );
  }

  const parsed = emptyObjectSchema.safeParse(json);
  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "This action does not accept additional payload fields.",
      400,
      extractZodDetails(parsed.error.issues)
    );
  }
}

export function parseRouteId(rawId: string | undefined): string {
  const trimmed = rawId?.trim() ?? "";
  if (!trimmed || !SAFE_ID_PATTERN.test(trimmed)) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Invalid request identifier.",
      400
    );
  }
  return trimmed;
}

export function parseQueryParams<T>(
  request: Request,
  schema: ZodSchema<T>
): T {
  const url = new URL(request.url);
  const raw: Record<string, string> = {};
  for (const [key, value] of url.searchParams.entries()) {
    raw[key] = value;
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Invalid query parameters.",
      400,
      extractZodDetails(parsed.error.issues)
    );
  }

  return parsed.data;
}
