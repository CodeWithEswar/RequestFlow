import "server-only";

import { AuthSource, UserRole, type PrismaClient } from "@prisma/client";
import { ERROR_CODES } from "@/constants/error-codes";
import { prisma } from "@/server/database/prisma";
import {
  isUniqueConstraintError,
  translateDatabaseError,
} from "@/server/database/database-error";
import { AppError } from "@/server/errors/app-error";
import type {
  AuthenticatedUser,
  VerifiedExternalIdentity,
} from "@/server/auth/auth.types";

const MAX_DISPLAY_NAME_LENGTH = 100;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeDisplayName(
  rawName: string | null | undefined,
  email: string
): string {
  const cleaned = rawName?.trim().replace(/\s+/g, " ");
  if (cleaned && cleaned.length > 0) {
    return cleaned.slice(0, MAX_DISPLAY_NAME_LENGTH);
  }
  const localPart = email.split("@")[0]?.trim();
  if (localPart && localPart.length > 0) {
    return localPart.slice(0, MAX_DISPLAY_NAME_LENGTH);
  }
  return "RequestFlow User";
}

export function sanitizeAvatarUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl || typeof rawUrl !== "string") {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function toAuthenticatedUser(user: {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  authSource: AuthSource;
}): AuthenticatedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: user.role,
    authSource: user.authSource,
  };
}

/**
 * Synchronizes a verified Supabase Google identity with the local Prisma User table.
 *
 * Security invariants:
 * - Links strictly by `authUserId`, NEVER by email alone.
 * - Never auto-links or takes ownership of existing local/demo accounts.
 * - Never trusts role claims from Google or editable Supabase `user_metadata`.
 * - Preserves existing `id` and `role` on every subsequent sign-in.
 * - Assigns `Creator` role by default to newly provisioned users.
 */
export async function syncSupabaseIdentity(
  identity: VerifiedExternalIdentity,
  client: PrismaClient = prisma
): Promise<AuthenticatedUser> {
  const authUserId = identity.authUserId.trim();
  const email = normalizeEmail(identity.email);

  if (!authUserId || !email || !email.includes("@")) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Verified identity is missing required account details.",
      400
    );
  }

  const name = normalizeDisplayName(identity.name, email);
  const avatarUrl = sanitizeAvatarUrl(identity.avatarUrl);

  const syncOnce = async () => {
    const existingByAuthId = await client.user.findUnique({
      where: { authUserId },
    });

    if (existingByAuthId) {
      if (existingByAuthId.authSource !== AuthSource.supabase) {
        throw new AppError(
          ERROR_CODES.CONFLICT,
          "This identity cannot be linked to a demonstration account.",
          409
        );
      }

      if (existingByAuthId.email !== email) {
        const emailOwner = await client.user.findUnique({
          where: { email },
          select: { id: true },
        });
        if (emailOwner && emailOwner.id !== existingByAuthId.id) {
          throw new AppError(
            ERROR_CODES.CONFLICT,
            "The updated email address is already associated with another account.",
            409
          );
        }
      }

      const updated = await client.user.update({
        where: { id: existingByAuthId.id },
        data: {
          name,
          avatarUrl,
          email,
        },
      });

      return toAuthenticatedUser(updated);
    }

    const existingByEmail = await client.user.findUnique({
      where: { email },
      select: { id: true, authSource: true },
    });

    if (existingByEmail) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "An account with this email already exists and cannot be automatically linked.",
        409
      );
    }

    const created = await client.user.create({
      data: {
        authUserId,
        email,
        name,
        avatarUrl,
        role: UserRole.Creator,
        authSource: AuthSource.supabase,
      },
    });

    return toAuthenticatedUser(created);
  };

  try {
    return await syncOnce();
  } catch (error) {
    // Handle concurrent first-time OAuth callback race cleanly
    if (isUniqueConstraintError(error)) {
      const racedUser = await client.user.findUnique({
        where: { authUserId },
      });
      if (racedUser && racedUser.authSource === AuthSource.supabase) {
        return toAuthenticatedUser(racedUser);
      }
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "An account with this email already exists and cannot be automatically linked.",
        409
      );
    }
    throw translateDatabaseError(error);
  }
}
