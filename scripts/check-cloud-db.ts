import { PrismaClient as CloudPrismaClient } from "../src/generated/prisma-cloud";

function isPostgresUrl(raw: string | undefined): raw is string {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return (
      parsed.protocol === "postgres:" || parsed.protocol === "postgresql:"
    );
  } catch {
    return false;
  }
}

async function main() {
  const url = process.env.CLOUD_DATABASE_URL?.trim();

  if (!isPostgresUrl(url)) {
    console.error(
      "CLOUD_DATABASE_URL is missing or not a valid postgres(ql):// connection string."
    );
    process.exit(1);
  }

  const client = new CloudPrismaClient({
    datasources: { db: { url } },
  });

  try {
    await client.$queryRaw`SELECT 1`;
    console.log("Cloud PostgreSQL connectivity: CONNECTED (SELECT 1 succeeded).");

    try {
      const [users, requests, events] = await Promise.all([
        client.user.count(),
        client.request.count(),
        client.workflowEvent.count(),
      ]);
      console.log(
        `Cloud schema check: READY (users=${users}, requests=${requests}, workflowEvents=${events}).`
      );
    } catch {
      console.error(
        "Cloud schema check: MIGRATION REQUIRED. Run `npm run db:cloud:deploy`."
      );
      process.exitCode = 1;
    }
  } catch {
    console.error(
      "Cloud PostgreSQL connectivity: UNAVAILABLE. Verify credentials, network access, and SSL settings (no secrets logged)."
    );
    process.exitCode = 1;
  } finally {
    await client.$disconnect();
  }
}

main().catch(() => {
  console.error("Cloud database diagnostic failed.");
  process.exit(1);
});
