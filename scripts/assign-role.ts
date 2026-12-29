import { AuthSource, PrismaClient, UserRole } from "@prisma/client";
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

async function main() {
  const raw = parseArgs(process.argv.slice(2));
  const result = argsSchema.safeParse(raw);

  if (!result.success || (!result.data.email && !result.data.authUserId)) {
    console.error(
      "Usage: npm run auth:assign-role -- (--email <email> | --auth-user-id <id>) --role <Creator|Reviewer>"
    );
    process.exit(1);
  }

  const { email, authUserId, role } = result.data;
  const prisma = new PrismaClient();

  try {
    const user = authUserId
      ? await prisma.user.findUnique({ where: { authUserId } })
      : await prisma.user.findUnique({
          where: { email: email!.toLowerCase() },
        });

    if (!user) {
      console.error("No matching user found.");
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
      `Role updated: user=${updated.id} email=${updated.email} role=${updated.role} authSource=${updated.authSource}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Role assignment failed:", error);
  process.exitCode = 1;
});
