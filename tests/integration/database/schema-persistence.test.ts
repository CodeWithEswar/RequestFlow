import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import {
  isForeignKeyConstraintError,
  isUniqueConstraintError,
  translateDatabaseError,
} from "@/server/database/database-error";
import { AppError } from "@/server/errors/app-error";

describe("Schema and persistence", () => {
  let testDb: IsolatedTestDatabase;

  beforeEach(() => {
    testDb = createIsolatedTestDatabase();
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("creates users and enforces unique email constraints", async () => {
    const user = await testDb.prisma.user.create({
      data: {
        name: "Alice Creator",
        email: "alice@example.com",
        role: UserRole.Creator,
      },
    });

    expect(user.id).toBeTruthy();
    expect(user.role).toBe(UserRole.Creator);

    let duplicateError: unknown;
    try {
      await testDb.prisma.user.create({
        data: {
          name: "Duplicate Alice",
          email: "alice@example.com",
          role: UserRole.Reviewer,
        },
      });
    } catch (error) {
      duplicateError = error;
    }

    expect(isUniqueConstraintError(duplicateError)).toBe(true);
    const translated = translateDatabaseError(duplicateError);
    expect(translated).toBeInstanceOf(AppError);
    expect((translated as AppError).code).toBe("CONFLICT");
    expect((translated as AppError).statusCode).toBe(409);
  });

  it("creates requests with default Draft status and persists across reconnect", async () => {
    const creator = await testDb.prisma.user.create({
      data: {
        name: "Bob Creator",
        email: "bob@example.com",
        role: UserRole.Creator,
      },
    });

    const created = await testDb.prisma.request.create({
      data: {
        title: "New monitor",
        description: "Need a 27-inch monitor for code review.",
        createdBy: creator.id,
      },
    });

    expect(created.status).toBe(RequestStatus.Draft);

    const event = await testDb.prisma.workflowEvent.create({
      data: {
        requestId: created.id,
        actorId: creator.id,
        fromStatus: null,
        toStatus: RequestStatus.Draft,
      },
    });

    expect(event.fromStatus).toBeNull();
    expect(event.toStatus).toBe(RequestStatus.Draft);

    const reconnected = await testDb.reconnect();
    const persisted = await reconnected.request.findUnique({
      where: { id: created.id },
      include: { workflowEvents: true },
    });

    expect(persisted).not.toBeNull();
    expect(persisted?.title).toBe("New monitor");
    expect(persisted?.status).toBe(RequestStatus.Draft);
    expect(persisted?.workflowEvents).toHaveLength(1);
    expect(persisted?.workflowEvents[0]?.id).toBe(event.id);
  });

  it("enforces foreign key integrity and restricts deletion of referenced records", async () => {
    let invalidCreatorError: unknown;
    try {
      await testDb.prisma.request.create({
        data: {
          title: "Orphan request",
          description: "Should fail because user does not exist.",
          createdBy: "nonexistent-user-id",
        },
      });
    } catch (error) {
      invalidCreatorError = error;
    }
    expect(isForeignKeyConstraintError(invalidCreatorError)).toBe(true);

    const creator = await testDb.prisma.user.create({
      data: {
        name: "Carol Creator",
        email: "carol@example.com",
        role: UserRole.Creator,
      },
    });

    const request = await testDb.prisma.request.create({
      data: {
        title: "Conference pass",
        description: "Attend engineering summit.",
        createdBy: creator.id,
      },
    });

    await testDb.prisma.workflowEvent.create({
      data: {
        requestId: request.id,
        actorId: creator.id,
        fromStatus: null,
        toStatus: RequestStatus.Draft,
      },
    });

    let deleteUserError: unknown;
    try {
      await testDb.prisma.user.delete({ where: { id: creator.id } });
    } catch (error) {
      deleteUserError = error;
    }
    expect(isForeignKeyConstraintError(deleteUserError)).toBe(true);

    let deleteRequestError: unknown;
    try {
      await testDb.prisma.request.delete({ where: { id: request.id } });
    } catch (error) {
      deleteRequestError = error;
    }
    expect(isForeignKeyConstraintError(deleteRequestError)).toBe(true);
  });
});
