import { z } from "zod";

export const REVIEW_QUEUE_STATUS_FILTERS = [
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
  "all",
] as const;
export type ReviewQueueStatusFilter =
  (typeof REVIEW_QUEUE_STATUS_FILTERS)[number];

export const REVIEW_SORT_OPTIONS = [
  "oldestSubmitted",
  "newestSubmitted",
  "recentlyUpdated",
  "recentlyDecided",
  "titleAsc",
] as const;
export type ReviewSortOption = (typeof REVIEW_SORT_OPTIONS)[number];

export const REVIEW_HISTORY_SCOPES = ["all", "mine"] as const;
export type ReviewHistoryScope = (typeof REVIEW_HISTORY_SCOPES)[number];

export const REVIEW_DECISIONS = ["Approved", "Rejected"] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

const positiveIntParam = (fallback: number, max: number) =>
  z.preprocess(
    (value) => (value === undefined || value === "" ? fallback : value),
    z.coerce
      .number()
      .int("Must be a whole number.")
      .min(1, "Must be at least 1.")
      .max(max, `Must not exceed ${max}.`)
  );

export const reviewQueueQuerySchema = z
  .object({
    status: z.enum(REVIEW_QUEUE_STATUS_FILTERS).default("Submitted"),
    search: z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
    sort: z.enum(REVIEW_SORT_OPTIONS).default("oldestSubmitted"),
    page: positiveIntParam(1, 10_000),
    pageSize: positiveIntParam(20, 50),
  })
  .strict();

export type ReviewQueueQuery = z.infer<typeof reviewQueueQuerySchema>;

export const reviewHistoryQuerySchema = z
  .object({
    scope: z.enum(REVIEW_HISTORY_SCOPES).default("all"),
    decision: z.enum(REVIEW_DECISIONS).optional(),
    search: z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
    page: positiveIntParam(1, 10_000),
    pageSize: positiveIntParam(20, 50),
  })
  .strict();

export type ReviewHistoryQuery = z.infer<typeof reviewHistoryQuerySchema>;
