import { z } from "zod";
import { WORKFLOW_ACTIONS } from "@/constants/workflow-actions";

export const workflowActionSchema = z
  .object({
    action: z.enum([
      WORKFLOW_ACTIONS.SUBMIT,
      WORKFLOW_ACTIONS.APPROVE,
      WORKFLOW_ACTIONS.REJECT,
      WORKFLOW_ACTIONS.CANCEL,
    ]),
  })
  .strict();

export type WorkflowActionInput = z.infer<typeof workflowActionSchema>;
