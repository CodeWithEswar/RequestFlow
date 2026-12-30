import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./src/index.mjs" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "requestflow-supabase-keepalive",
    compatibilityDate: "2026-12-17",
    entrypoint,
    observability: {
      enabled: true,
      logs: { enabled: true },
    },
    env: {
      HEARTBEAT_URL: bindings.text(
        "https://requestflow1.vercel.app/api/internal/heartbeat"
      ),
    },
    triggers: [
      // Runs once daily at 06:00 UTC (well under Supabase's 7-day inactivity pause window).
      triggers.scheduled({
        schedule: "0 6 * * *",
      }),
    ],
  },
});
