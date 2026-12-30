import "server-only";

import { ERROR_CODES } from "@/constants/error-codes";
import { PERMISSIONS } from "@/constants/permissions";
import {
  WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import {
  createRequestSchema,
  updateRequestSchema,
  type CreateRequestInput,
  type UpdateRequestInput,
} from "@/schemas/request.schema";
import { workflowActionSchema } from "@/schemas/workflow.schema";
import { AppError } from "@/server/errors/app-error";
import {
  canReadRequest,
  hasPermission,
  toAuthorizationError,
} from "@/server/authorization/authorization.service";
import {
  createRequestWithInitialEvent,
} from "@/server/repositories/request-persistence";
import {
  conditionalUpdateDraftRequest,
  findRequestByIdWithHistory,
} from "@/server/repositories/request.repository";
import { toSerializedRequest } from "@/server/mappers/request.mapper";
import { toSerializedWorkflowEvent } from "@/server/mappers/workflow-event.mapper";
import { getTransitionDefinition } from "@/server/workflow/transition-validator";
import { executeTransition } from "@/server/workflow/workflow-engine";
import { getWorkflowHistoryEvents } from "@/server/workflow/workflow-history.service";
import { getActionEligibility } from "@/server/workflow/action-eligibility";
import { requireWorkspaceContext, type WorkspaceContext } from "@/server/workspace/workspace-context";
import type { SerializedRequest } from "@/types/request";
import type {
  SerializedWorkflowEvent,
  WorkflowActionEligibility,
} from "@/types/workflow";

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    details[key] ??= [];
    details[key]!.push(issue.message);
  }
  return details;
}

async function resolveContext(
  provided?: WorkspaceContext
): Promise<WorkspaceContext> {
  return provided ?? (await requireWorkspaceContext());
}

/**
 * Creates a Draft request and its initial WorkflowEvent atomically in the
 * verified workspace database. Never trusts client-supplied owner, status, or ID.
 */
export async function createRequestForWorkspace(
  rawInput: CreateRequestInput,
  providedContext?: WorkspaceContext
): Promise<{
  request: SerializedRequest;
  event: SerializedWorkflowEvent;
}> {
  const context = await resolveContext(providedContext);

  if (!hasPermission(context.user.role, PERMISSIONS.REQUEST_CREATE)) {
    throw toAuthorizationError({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
  }

  const parsed = createRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Please check the request details and try again.",
      400,
      extractFieldErrors(parsed.error.issues)
    );
  }

  const { request, event } = await createRequestWithInitialEvent(
    {
      title: parsed.data.title,
      description: parsed.data.description,
      createdBy: context.user.id,
    },
    context.db
  );

  return {
    request: toSerializedRequest(request),
    event: {
      ...toSerializedWorkflowEvent(event),
      actorName: context.user.name,
      actorRole: context.user.role,
    },
  };
}

/**
 * Executes any registered workflow action through the centralized 10-step
 * pipeline: workspace -> identity -> permission -> resource fetch ->
 * ownership/visibility -> transition validation -> atomic conditional update ->
 * event append -> sanitized DTO return.
 */
export async function executeWorkflowActionForWorkspace(
  input: { requestId: string; action: WorkflowAction },
  providedContext?: WorkspaceContext
): Promise<{
  request: SerializedRequest;
  event: SerializedWorkflowEvent;
}> {
  const context = await resolveContext(providedContext);

  const parsedAction = workflowActionSchema.safeParse({ action: input.action });
  if (!parsedAction.success) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "The requested workflow action is not supported.",
      400
    );
  }

  const definition = getTransitionDefinition(parsedAction.data.action);
  if (!definition) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "The requested workflow action is not supported.",
      400
    );
  }

  if (!hasPermission(context.user.role, definition.requiredPermission)) {
    throw toAuthorizationError({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
  }

  const existing = await findRequestByIdWithHistory(
    input.requestId,
    context.db
  );

  if (!existing) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  const readDecision = canReadRequest(context.user, existing);
  if (!readDecision.allowed) {
    throw toAuthorizationError(readDecision);
  }

  if (definition.requiresOwnership && existing.createdBy !== context.user.id) {
    throw toAuthorizationError({
      allowed: false,
      reason: "RESOURCE_NOT_OWNED",
    });
  }

  const { request, event } = await executeTransition({
    requestId: existing.id,
    action: parsedAction.data.action,
    actorId: context.user.id,
    expectedStatus: existing.status,
    requireOwnerId: definition.requiresOwnership ? context.user.id : undefined,
    db: context.db,
  });

  return {
    request: toSerializedRequest(request),
    event: {
      ...toSerializedWorkflowEvent(event),
      actorName: context.user.name,
      actorRole: context.user.role,
    },
  };
}

export function submitRequestForWorkspace(
  requestId: string,
  context?: WorkspaceContext
) {
  return executeWorkflowActionForWorkspace(
    { requestId, action: WORKFLOW_ACTIONS.SUBMIT },
    context
  );
}

export function approveRequestForWorkspace(
  requestId: string,
  context?: WorkspaceContext
) {
  return executeWorkflowActionForWorkspace(
    { requestId, action: WORKFLOW_ACTIONS.APPROVE },
    context
  );
}

export function rejectRequestForWorkspace(
  requestId: string,
  context?: WorkspaceContext
) {
  return executeWorkflowActionForWorkspace(
    { requestId, action: WORKFLOW_ACTIONS.REJECT },
    context
  );
}

export function cancelRequestForWorkspace(
  requestId: string,
  context?: WorkspaceContext
) {
  return executeWorkflowActionForWorkspace(
    { requestId, action: WORKFLOW_ACTIONS.CANCEL },
    context
  );
}

export async function updateDraftRequestForWorkspace(
  requestId: string,
  rawInput: UpdateRequestInput,
  providedContext?: WorkspaceContext
): Promise<{
  request: SerializedRequest;
  eligibleActions: WorkflowActionEligibility[];
}> {
  const context = await resolveContext(providedContext);

  if (!hasPermission(context.user.role, PERMISSIONS.REQUEST_CREATE)) {
    throw toAuthorizationError({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
  }

  const parsed = updateRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      "Please check the request details and try again.",
      400,
      extractFieldErrors(parsed.error.issues)
    );
  }

  const existing = await findRequestByIdWithHistory(requestId, context.db);
  if (!existing || existing.createdBy !== context.user.id) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  if (existing.status !== "Draft") {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Only Draft requests can be edited.",
      409
    );
  }

  const result = await conditionalUpdateDraftRequest(
    {
      id: existing.id,
      ownerId: context.user.id,
      title: parsed.data.title,
      description: parsed.data.description,
    },
    context.db
  );

  if (!result.updated) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "This request was modified or submitted concurrently. Please refresh and try again.",
      409
    );
  }

  const updated = await findRequestByIdWithHistory(existing.id, context.db);
  if (!updated) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  return {
    request: toSerializedRequest(updated),
    eligibleActions: getActionEligibility(context.user, updated, {
      workspaceAvailable: true,
    }),
  };
}

export async function getRequestByIdForWorkspace(
  requestId: string,
  providedContext?: WorkspaceContext
): Promise<{
  request: SerializedRequest;
  eligibleActions: WorkflowActionEligibility[];
}> {
  const context = await resolveContext(providedContext);
  const existing = await findRequestByIdWithHistory(requestId, context.db);

  if (!existing) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  const decision = canReadRequest(context.user, existing);
  if (!decision.allowed) {
    throw toAuthorizationError(decision);
  }

  return {
    request: toSerializedRequest(existing),
    eligibleActions: getActionEligibility(context.user, existing, {
      workspaceAvailable: true,
    }),
  };
}

export async function getRequestHistoryForWorkspace(
  requestId: string,
  providedContext?: WorkspaceContext
): Promise<SerializedWorkflowEvent[]> {
  const context = await resolveContext(providedContext);
  const existing = await findRequestByIdWithHistory(requestId, context.db);

  if (!existing) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  const decision = canReadRequest(context.user, existing);
  if (!decision.allowed) {
    throw toAuthorizationError(decision);
  }

  return getWorkflowHistoryEvents(existing.id, context.db);
}
