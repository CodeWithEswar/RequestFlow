import "server-only";

import { AuthSource, type PrismaClient, type UserRole } from "@prisma/client";
import { ERROR_CODES } from "@/constants/error-codes";
import { prisma } from "@/server/database/prisma";
import { AppError } from "@/server/errors/app-error";
import type { AuthenticatedUser } from "@/server/auth/auth.types";

/**
 * Trusted server-only role assignment helper for verified Supabase-linked users.
 * Never exposed through any public API endpoint.
 */
export async function assignRoleToSupabaseUser(
  input: { authUserId: string; role: UserRole },
  client: PrismaClient = prisma
): Promise<AuthenticatedUser> {
  const user = await client.user.findUnique({
    where: { authUserId: input.authUserId },
  });

  if (!user) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "No user found for the specified external identity.",
      404
    );
  }

  if (user.authSource !== AuthSource.supabase || !user.authUserId) {
    throw new AppError(
      ERROR_CODES.FORBIDDEN,
      "Cannot modify role for a non-Supabase account.",
      403
    );
  }

  const updated = await client.user.update({
    where: { id: user.id },
    data: { role: input.role },
  });

  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    avatarUrl: updated.avatarUrl,
    role: updated.role,
    authSource: updated.authSource,
  };
}
