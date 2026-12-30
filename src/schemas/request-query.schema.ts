import { z } from "zod";
import { REQUEST_STATUSES } from "@/constants/request-status";

export const REQUEST_SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "title",
] as const;

export const SORT_ORDERS = ["asc", "desc"] as const;

export type RequestSortField = (typeof REQUEST_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

const positiveIntParam = (fallback: number, max: number) =>
  z.preprocess(
    (value) => (value === undefined || value === "" ? fallback : value),
    z.coerce
      .number()
      .int("Must be a whole number.")
      .min(1, "Must be at least 1.")
      .max(max, `Must not exceed ${max}.`)
  );

export const requestListQuerySchema = z
  .object({
    page: positiveIntParam(1, 10_000),
    pageSize: positiveIntParam(20, 100),
    search: z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
    status: z
      .enum([
        REQUEST_STATUSES.DRAFT,
        REQUEST_STATUSES.SUBMITTED,
        REQUEST_STATUSES.APPROVED,
        REQUEST_STATUSES.REJECTED,
        REQUEST_STATUSES.CANCELLED,
      ])
      .optional(),
    sortBy: z.enum(REQUEST_SORT_FIELDS).default("createdAt"),
    sortOrder: z.enum(SORT_ORDERS).default("desc"),
  })
  .strict();

export type RequestListQuery = z.infer<typeof requestListQuerySchema>;

export const activityQuerySchema = z
  .object({
    limit: positiveIntParam(10, 50),
    search: requestListQuerySchema.shape.search,
    status: requestListQuerySchema.shape.status,
    since: z.iso.datetime().optional(),
    before: z.iso.datetime().optional(),
    beforeId: z.string().min(1).max(128).optional(),
  })
  .strict()
  .refine((q) => Boolean(q.before) === Boolean(q.beforeId), "Incomplete activity cursor");

export type ActivityQuery = z.infer<typeof activityQuerySchema>;
