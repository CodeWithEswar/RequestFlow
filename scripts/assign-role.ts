import {
  AuthSource,
  PrismaClient as CloudPrismaClient,
  UserRole,
} from "../src/generated/prisma-cloud";
import { z } from "zod";

const argsSchema = z.object({
  email: z.string().trim().email().optional(),
  authUserId: z.string().trim().min(1).optional(),
  role: z.nativeEnum(UserRole),
});

function parseArgs(argv: string[]) {
  const parsed: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--email" && argv[i + 1]) {
      parsed.email = argv[i + 1]!;
      i += 1;
    } else if (token === "--auth-user-id" && argv[i + 1]) {
      parsed.authUserId = argv[i + 1]!;
      i += 1;
    } else if (token === "--role" && argv[i + 1]) {
      parsed.role = argv[i + 1]!;
      i += 1;
    }
  }
  return parsed;
}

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
  const raw = parseArgs(process.argv.slice(2));
  const result = argsSchema.safeParse(raw);

  if (!result.success || (!result.data.email && !result.data.authUserId)) {
    console.error(
      "Usage: npm run auth:assign-role -- (--email <email> | --auth-user-id <id>) --role <Creator|Reviewer>"
    );
    process.exit(1);
  }

  const url = process.env.CLOUD_DATABASE_URL?.trim();
  if (!isPostgresUrl(url)) {
    console.error(
      "CLOUD_DATABASE_URL must be set to a valid Supabase PostgreSQL connection string."
    );
    process.exit(1);
  }

  const { email, authUserId, role } = result.data;
  const prisma = new CloudPrismaClient({
    datasources: { db: { url } },
  });

  try {
    const user = authUserId
      ? await prisma.user.findUnique({ where: { authUserId } })
      : await prisma.user.findUnique({
          where: { email: email!.toLowerCase() },
        });

    if (!user) {
      console.error("No matching Cloud user found.");
      process.exit(1);
    }

    if (user.authSource !== AuthSource.supabase || !user.authUserId) {
      console.error(
        "Refusing to modify role: target user is not a verified Supabase-linked identity."
      );
      process.exit(1);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { role },
      select: { id: true, email: true, role: true, authSource: true },
    });

    console.log(
      `Cloud role updated: user=${updated.id} email=${updated.email} role=${updated.role} authSource=${updated.authSource}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Role assignment failed (check CLOUD_DATABASE_URL and target user).");
  process.exitCode = 1;
});
