import { requireUser } from "@/server/auth/current-user";
import { errorResponse, successResponse } from "@/server/errors/api-response";

export async function GET() {
  try {
    const user = await requireUser();
    const response = successResponse(user, 200);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }
}
