import { appConfig } from "@/config/app.config";
import { successResponse } from "@/server/errors/api-response";

export function GET() {
  return successResponse({
    service: appConfig.name,
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
}