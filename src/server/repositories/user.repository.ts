import "server-only";

import type { User as PrismaUser, UserRole } from "@prisma/client";
import { prisma } from "@/server/database/prisma";
import type { DbClient } from "@/server/database/types";

export async function findUserById(
  id: string,
  client: DbClient = prisma
): Promise<PrismaUser | null> {
  return client.user.findUnique({
    where: { id },
  });
}

export async function findUserByAuthUserId(
  authUserId: string,
  client: DbClient = prisma
): Promise<PrismaUser | null> {
  return client.user.findUnique({
    where: { authUserId },
  });
}

export async function findUserByEmail(
  email: string,
  client: DbClient = prisma
): Promise<PrismaUser | null> {
  const normalized = email.trim().toLowerCase();
  return client.user.findUnique({
    where: { email: normalized },
  });
}

export async function findUsersByRole(
  role: UserRole,
  client: DbClient = prisma
): Promise<PrismaUser[]> {
  return client.user.findMany({
    where: { role },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}
