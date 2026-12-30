import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { getSystemDiagnostics } from "@/server/database/diagnostics";

/**
 * Protected system diagnostics endpoint.
 * Returns ONLY sanitized connectivity states — never hostnames, credentials,
 * connection strings, tokens, or raw database errors.
 */
export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    await resolveApiContext(request);
    const snapshot = await getSystemDiagnostics();
    return apiSuccess(snapshot);
  });
}
