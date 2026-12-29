import "server-only";

import type { User as PrismaUser } from "@prisma/client";
import type { SerializedUser, User } from "@/types/user";

export function toDomainUser(user: Pick<PrismaUser, "id" | "role">): User {
  return {
    id: user.id,
    role: user.role,
  };
}

export function toSerializedUser(user: PrismaUser): SerializedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: user.role,
    authSource: user.authSource,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
