import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api/api-client";
import { ApiClientError, isApiClientError } from "@/lib/api/api-error";
import {
  normalizeListQuery,
  requestQueryKeys,
} from "@/features/requests/query-keys";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";

describe("Typed API client and query keys", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses successful enveloped responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { id: "r1" } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
    );

    const data = await apiFetch<{ id: string }>("/api/requests/r1");
    expect(data).toEqual({ id: "r1" });
  });

  it("translates structured API error envelopes into ApiClientError preserving status and code", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "INVALID_TRANSITION",
              message: "This request cannot be approved in its current status.",
            },
          }),
          { status: 409, headers: { "content-type": "application/json" } }
        )
      )
    );

    try {
      await apiFetch("/api/requests/r1/approve", { method: "POST" });
      expect.unreachable("Should have thrown");
    } catch (error) {
      expect(isApiClientError(error)).toBe(true);
      const apiErr = error as ApiClientError;
      expect(apiErr.status).toBe(409);
      expect(apiErr.isConflict).toBe(true);
      expect(apiErr.code).toBe("INVALID_TRANSITION");
    }
  });

  it("handles malformed JSON, network failures, and abort signals cleanly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response("not-json-html", {
          status: 502,
          headers: { "content-type": "text/html" },
        })
      )
    );
    await expect(apiFetch("/api/requests")).rejects.toMatchObject({
      status: 502,
      code: "MALFORMED_RESPONSE",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"))
    );
    await expect(apiFetch("/api/requests")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });

    const abortErr = new DOMException("Aborted", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(abortErr));
    await expect(apiFetch("/api/requests")).rejects.toBe(abortErr);
  });

  it("builds normalized, workspace- and user-scoped query keys", () => {
    expect(
      normalizeListQuery({ search: "  laptop  " })
    ).toEqual({
      page: 1,
      pageSize: 20,
      search: "laptop",
      status: null,
      sortBy: "createdAt",
      sortOrder: "desc",
    });

    expect(
      requestQueryKeys.list("cloud", "u1", { search: " laptop " })
    ).toEqual(requestQueryKeys.list("cloud", "u1", { search: "laptop" }));

    expect(requestQueryKeys.list("cloud", "u1")).not.toEqual(
      requestQueryKeys.list("local", "u1")
    );
    expect(dashboardQueryKeys.summary("cloud", "u1")).not.toEqual(
      dashboardQueryKeys.summary("local", "u1")
    );
  });
});
