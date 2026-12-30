import type { ApiResponse } from "@/types/api";
import { ApiClientError } from "@/lib/api/api-error";

export interface ApiFetchOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

/**
 * Reusable typed Fetch API client for same-origin RequestFlow endpoints.
 * - Never exposes raw auth tokens.
 * - Never retries mutations automatically.
 * - Safely handles non-JSON bodies, malformed JSON, aborts, and network errors.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { method = "GET", body, signal, headers = {} } = options;
  const requestHeaders: Record<string, string> = { ...headers };

  let serializedBody: string | undefined;
  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: requestHeaders,
      body: serializedBody,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the server. Check your connection and try again."
    );
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      response.status,
      "MALFORMED_RESPONSE",
      response.ok
        ? "Received an unexpected response from the server."
        : "The request could not be completed. Please try again."
    );
  }

  if (!response.ok || !payload || !payload.success) {
    const apiErr = payload && !payload.success ? payload.error : undefined;
    throw new ApiClientError(
      response.status,
      apiErr?.code ?? "INTERNAL_ERROR",
      apiErr?.message ?? "The request could not be completed. Please try again.",
      apiErr?.details
    );
  }

  return payload.data;
}
