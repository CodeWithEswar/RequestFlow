import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import {
  SEED_REQUESTS,
  SEED_USERS,
  SEED_WORKFLOW_EVENTS,
  seedDatabase,
} from "../../../prisma/seed";

describe("Idempotent database seeding", () => {
  let testDb: IsolatedTestDatabase;

  beforeEach(() => {
    testDb = createIsolatedTestDatabase();
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("seeds demo users, all 5 request statuses, and consistent workflow events", async () => {
    const summary = await seedDatabase(testDb.prisma);

    expect(summary.usersCreated).toBe(SEED_USERS.length);
    expect(summary.requestsCreated).toBe(SEED_REQUESTS.length);
    expect(summary.eventsCreated).toBe(SEED_WORKFLOW_EVENTS.length);

    const users = await testDb.prisma.user.findMany();
    const requests = await testDb.prisma.request.findMany();
    const events = await testDb.prisma.workflowEvent.findMany();

    expect(users).toHaveLength(2);
    expect(requests).toHaveLength(5);
    expect(events).toHaveLength(12);

    const statuses = new Set(requests.map((r) => r.status));
    expect(statuses).toEqual(
      new Set([
        RequestStatus.Draft,
        RequestStatus.Submitted,
        RequestStatus.Approved,
        RequestStatus.Rejected,
        RequestStatus.Cancelled,
      ])
    );
  });

  it("is idempotent and preserves modified demo records and non-seed records", async () => {
    await seedDatabase(testDb.prisma);

    const customUser = await testDb.prisma.user.create({
      data: {
        name: "Custom User",
        email: "custom@example.com",
        role: UserRole.Creator,
      },
    });
    const customRequest = await testDb.prisma.request.create({
      data: {
        title: "Custom request",
        description: "Must not be deleted by seeding.",
        createdBy: customUser.id,
      },
    });

    await testDb.prisma.request.update({
      where: { id: "seed-req-draft" },
      data: { title: "User-edited draft title" },
    });

    const secondSummary = await seedDatabase(testDb.prisma);
    expect(secondSummary.usersCreated).toBe(0);
    expect(secondSummary.requestsCreated).toBe(0);
    expect(secondSummary.eventsCreated).toBe(0);

    expect(await testDb.prisma.user.count()).toBe(3);
    expect(await testDb.prisma.request.count()).toBe(6);
    expect(await testDb.prisma.workflowEvent.count()).toBe(12);

    const editedDemo = await testDb.prisma.request.findUnique({
      where: { id: "seed-req-draft" },
    });
    expect(editedDemo?.title).toBe("User-edited draft title");

    const preservedCustom = await testDb.prisma.request.findUnique({
      where: { id: customRequest.id },
    });
    expect(preservedCustom).not.toBeNull();
  });
});
