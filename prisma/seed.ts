import {
  AuthSource,
  PrismaClient,
  RequestStatus,
  UserRole,
} from "@prisma/client";
import { pathToFileURL } from "node:url";

export interface SeedSummary {
  usersCreated: number;
  usersExisting: number;
  requestsCreated: number;
  requestsExisting: number;
  eventsCreated: number;
  eventsExisting: number;
}

export const SEED_USERS = [
  {
    id: "seed-user-creator",
    name: "Demo Creator",
    email: "creator@example.com",
    role: UserRole.Creator,
    authSource: AuthSource.demo,
  },
  {
    id: "seed-user-reviewer",
    name: "Demo Reviewer",
    email: "reviewer@example.com",
    role: UserRole.Reviewer,
    authSource: AuthSource.demo,
  },
] as const;

export const SEED_REQUESTS = [
  {
    id: "seed-req-draft",
    title: "Development equipment purchase",
    description:
      "Requesting approval to purchase a laptop, external monitor, and docking station for local engineering work.",
    status: RequestStatus.Draft,
    createdBy: "seed-user-creator",
    createdAt: new Date("2026-12-20T09:00:00.000Z"),
    updatedAt: new Date("2026-12-20T09:00:00.000Z"),
  },
  {
    id: "seed-req-submitted",
    title: "Software license access",
    description:
      "Requesting an annual seat for our project tracking and API documentation suite to support sprint delivery.",
    status: RequestStatus.Submitted,
    createdBy: "seed-user-creator",
    createdAt: new Date("2026-12-21T10:00:00.000Z"),
    updatedAt: new Date("2026-12-21T10:20:00.000Z"),
  },
  {
    id: "seed-req-approved",
    title: "Travel reimbursement",
    description:
      "Reimbursement request for train travel and hotel accommodation during the quarterly engineering workshop.",
    status: RequestStatus.Approved,
    createdBy: "seed-user-creator",
    createdAt: new Date("2026-12-22T08:30:00.000Z"),
    updatedAt: new Date("2026-12-22T14:15:00.000Z"),
  },
  {
    id: "seed-req-rejected",
    title: "Training program approval",
    description:
      "Requesting sponsorship for an external cloud architecture bootcamp scheduled outside the current training budget cycle.",
    status: RequestStatus.Rejected,
    createdBy: "seed-user-creator",
    createdAt: new Date("2026-12-23T11:15:00.000Z"),
    updatedAt: new Date("2026-12-23T16:45:00.000Z"),
  },
  {
    id: "seed-req-cancelled",
    title: "Infrastructure access request",
    description:
      "Temporary staging database read access request withdrawn after the diagnostic investigation completed.",
    status: RequestStatus.Cancelled,
    createdBy: "seed-user-creator",
    createdAt: new Date("2026-12-24T14:00:00.000Z"),
    updatedAt: new Date("2026-12-24T15:30:00.000Z"),
  },
] as const;

export const SEED_WORKFLOW_EVENTS = [
  // Draft request
  {
    id: "seed-evt-draft-1",
    requestId: "seed-req-draft",
    actorId: "seed-user-creator",
    fromStatus: null,
    toStatus: RequestStatus.Draft,
    occurredAt: new Date("2026-12-20T09:00:00.000Z"),
  },
  // Submitted request
  {
    id: "seed-evt-submitted-1",
    requestId: "seed-req-submitted",
    actorId: "seed-user-creator",
    fromStatus: null,
    toStatus: RequestStatus.Draft,
    occurredAt: new Date("2026-12-21T10:00:00.000Z"),
  },
  {
    id: "seed-evt-submitted-2",
    requestId: "seed-req-submitted",
    actorId: "seed-user-creator",
    fromStatus: RequestStatus.Draft,
    toStatus: RequestStatus.Submitted,
    occurredAt: new Date("2026-12-21T10:20:00.000Z"),
  },
  // Approved request
  {
    id: "seed-evt-approved-1",
    requestId: "seed-req-approved",
    actorId: "seed-user-creator",
    fromStatus: null,
    toStatus: RequestStatus.Draft,
    occurredAt: new Date("2026-12-22T08:30:00.000Z"),
  },
  {
    id: "seed-evt-approved-2",
    requestId: "seed-req-approved",
    actorId: "seed-user-creator",
    fromStatus: RequestStatus.Draft,
    toStatus: RequestStatus.Submitted,
    occurredAt: new Date("2026-12-22T09:00:00.000Z"),
  },
  {
    id: "seed-evt-approved-3",
    requestId: "seed-req-approved",
    actorId: "seed-user-reviewer",
    fromStatus: RequestStatus.Submitted,
    toStatus: RequestStatus.Approved,
    occurredAt: new Date("2026-12-22T14:15:00.000Z"),
  },
  // Rejected request
  {
    id: "seed-evt-rejected-1",
    requestId: "seed-req-rejected",
    actorId: "seed-user-creator",
    fromStatus: null,
    toStatus: RequestStatus.Draft,
    occurredAt: new Date("2026-12-23T11:15:00.000Z"),
  },
  {
    id: "seed-evt-rejected-2",
    requestId: "seed-req-rejected",
    actorId: "seed-user-creator",
    fromStatus: RequestStatus.Draft,
    toStatus: RequestStatus.Submitted,
    occurredAt: new Date("2026-12-23T11:45:00.000Z"),
  },
  {
    id: "seed-evt-rejected-3",
    requestId: "seed-req-rejected",
    actorId: "seed-user-reviewer",
    fromStatus: RequestStatus.Submitted,
    toStatus: RequestStatus.Rejected,
    occurredAt: new Date("2026-12-23T16:45:00.000Z"),
  },
  // Cancelled request
  {
    id: "seed-evt-cancelled-1",
    requestId: "seed-req-cancelled",
    actorId: "seed-user-creator",
    fromStatus: null,
    toStatus: RequestStatus.Draft,
    occurredAt: new Date("2026-12-24T14:00:00.000Z"),
  },
  {
    id: "seed-evt-cancelled-2",
    requestId: "seed-req-cancelled",
    actorId: "seed-user-creator",
    fromStatus: RequestStatus.Draft,
    toStatus: RequestStatus.Submitted,
    occurredAt: new Date("2026-12-24T14:20:00.000Z"),
  },
  {
    id: "seed-evt-cancelled-3",
    requestId: "seed-req-cancelled",
    actorId: "seed-user-creator",
    fromStatus: RequestStatus.Submitted,
    toStatus: RequestStatus.Cancelled,
    occurredAt: new Date("2026-12-24T15:30:00.000Z"),
  },
] as const;

export async function seedDatabase(
  client: PrismaClient
): Promise<SeedSummary> {
  return client.$transaction(async (tx) => {
    const summary: SeedSummary = {
      usersCreated: 0,
      usersExisting: 0,
      requestsCreated: 0,
      requestsExisting: 0,
      eventsCreated: 0,
      eventsExisting: 0,
    };

    const userIdMap = new Map<string, string>();

    for (const seedUser of SEED_USERS) {
      const existing = await tx.user.findFirst({
        where: {
          OR: [{ id: seedUser.id }, { email: seedUser.email }],
        },
        select: { id: true },
      });

      if (existing) {
        userIdMap.set(seedUser.id, existing.id);
        summary.usersExisting += 1;
        continue;
      }

      const created = await tx.user.create({
        data: seedUser,
        select: { id: true },
      });
      userIdMap.set(seedUser.id, created.id);
      summary.usersCreated += 1;
    }

    const requestExistsSet = new Set<string>();

    for (const seedRequest of SEED_REQUESTS) {
      const existing = await tx.request.findUnique({
        where: { id: seedRequest.id },
        select: { id: true },
      });

      if (existing) {
        requestExistsSet.add(seedRequest.id);
        summary.requestsExisting += 1;
        continue;
      }

      const resolvedCreatorId =
        userIdMap.get(seedRequest.createdBy) ?? seedRequest.createdBy;

      await tx.request.create({
        data: {
          id: seedRequest.id,
          title: seedRequest.title,
          description: seedRequest.description,
          status: seedRequest.status,
          createdBy: resolvedCreatorId,
          createdAt: seedRequest.createdAt,
          updatedAt: seedRequest.updatedAt,
        },
      });
      summary.requestsCreated += 1;
    }

    for (const seedEvent of SEED_WORKFLOW_EVENTS) {
      const existing = await tx.workflowEvent.findUnique({
        where: { id: seedEvent.id },
        select: { id: true },
      });

      if (existing) {
        summary.eventsExisting += 1;
        continue;
      }

      // Skip creating events for a pre-existing request if an operator altered its history intentionally
      // unless it's a freshly created seed request or the event ID simply doesn't exist yet.
      const resolvedActorId =
        userIdMap.get(seedEvent.actorId) ?? seedEvent.actorId;

      if (requestExistsSet.has(seedEvent.requestId)) {
        const eventCountForRequest = await tx.workflowEvent.count({
          where: { requestId: seedEvent.requestId },
        });
        if (eventCountForRequest > 0) {
          summary.eventsExisting += 1;
          continue;
        }
      }

      await tx.workflowEvent.create({
        data: {
          id: seedEvent.id,
          requestId: seedEvent.requestId,
          actorId: resolvedActorId,
          fromStatus: seedEvent.fromStatus,
          toStatus: seedEvent.toStatus,
          occurredAt: seedEvent.occurredAt,
        },
      });
      summary.eventsCreated += 1;
    }

    return summary;
  });
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const summary = await seedDatabase(prisma);
    console.log("Seed completed successfully:");
    console.log(
      `  Users:          ${summary.usersCreated} created, ${summary.usersExisting} existing`
    );
    console.log(
      `  Requests:       ${summary.requestsCreated} created, ${summary.requestsExisting} existing`
    );
    console.log(
      `  WorkflowEvents: ${summary.eventsCreated} created, ${summary.eventsExisting} existing`
    );
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  main().catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  });
}
