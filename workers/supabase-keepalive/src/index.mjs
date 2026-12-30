const DEFAULT_HEARTBEAT_URL =
  "https://requestflow1.vercel.app/api/internal/heartbeat";

async function sendHeartbeat(env) {
  const url = (env.HEARTBEAT_URL || DEFAULT_HEARTBEAT_URL).trim();
  const secret = (env.CRON_SECRET || "").trim();

  if (!secret) {
    throw new Error("Missing CRON_SECRET Worker secret.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "x-heartbeat-source": "cloudflare-cron",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(
        `Heartbeat failed with HTTP ${response.status}: ${body.slice(0, 200)}`
      );
    }

    console.log("Supabase heartbeat succeeded:", response.status);
  } finally {
    clearTimeout(timeout);
  }
}

const worker = {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(sendHeartbeat(env));
  },
};

export default worker;
