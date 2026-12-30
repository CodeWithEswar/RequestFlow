import { z } from "zod";
import { REQUEST_LIMITS } from "@/constants/request-limits";

export const createRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required.")
      .max(
        REQUEST_LIMITS.TITLE_MAX_LENGTH,
        `Title cannot exceed ${REQUEST_LIMITS.TITLE_MAX_LENGTH} characters.`
      ),
    description: z
      .string()
      .trim()
      .min(1, "Description is required.")
      .max(
        REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH,
        `Description cannot exceed ${REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH} characters.`
      ),
  })
  .strict();

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

/**
 * Strict draft-update schema: allows editing only title and description.
 * Rejects status, createdBy, id, role, or any unexpected properties.
 */
export const updateRequestSchema = createRequestSchema;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
