import { fireModuleMail } from "@/lib/mail-studio/module-mail";
import { buildApprovalMailVars, getCompanyName, type MailPerson } from "@/lib/mail-studio/approval-mail";

const MODULE = "movements";

export type WorkflowMailContext = {
  tenantId: string;
  instanceId: string;
  employee: MailPerson;
  workflowName: string;
  stepName?: string;
  movementType?: string;
  portalPath?: string;
  extra?: Record<string, string>;
};

async function varsFrom(ctx: WorkflowMailContext) {
  const companyName = await getCompanyName(ctx.tenantId);
  const base = buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    referenceNo: `MOV-${ctx.instanceId.slice(-8).toUpperCase()}`,
    details: `${ctx.workflowName}${ctx.stepName ? ` · ${ctx.stepName}` : ""}`,
    portalPath: ctx.portalPath || "/panel/movements",
    extra: {
      movement_type: ctx.movementType || ctx.workflowName,
      effective_date: new Date().toLocaleDateString("tr-TR"),
      from_department: ctx.extra?.from_department || "",
      to_department: ctx.extra?.to_department || "",
      ...(ctx.extra || {}),
    },
  });
  return base;
}

export async function fireWorkflowRequestSubmitted(
  ctx: WorkflowMailContext,
  assigneeEmail: string | null | undefined
) {
  if (!assigneeEmail) return;
  const v = await varsFrom(ctx);
  fireModuleMail(MODULE, ctx.tenantId, "REQUEST_SUBMITTED", assigneeEmail, v, {
    referenceId: ctx.instanceId,
  });
}

export async function fireWorkflowApproved(
  ctx: WorkflowMailContext,
  recipientEmail: string | null | undefined
) {
  if (!recipientEmail) return;
  const v = await varsFrom(ctx);
  fireModuleMail(MODULE, ctx.tenantId, "APPROVED", recipientEmail, v, {
    referenceId: ctx.instanceId,
  });
}

export async function fireWorkflowRejected(
  ctx: WorkflowMailContext,
  recipientEmail: string | null | undefined,
  reason?: string
) {
  if (!recipientEmail) return;
  const companyName = await getCompanyName(ctx.tenantId);
  const v = buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    referenceNo: `MOV-${ctx.instanceId.slice(-8).toUpperCase()}`,
    details: ctx.workflowName,
    portalPath: ctx.portalPath || "/panel/movements",
    rejectionReason: reason,
    extra: ctx.extra,
  });
  fireModuleMail(MODULE, ctx.tenantId, "REQUEST_REJECTED", recipientEmail, v, {
    referenceId: ctx.instanceId,
  });
}

export async function fireWorkflowCancelled(
  ctx: WorkflowMailContext,
  recipientEmail: string | null | undefined,
  reason?: string
) {
  if (!recipientEmail) return;
  const companyName = await getCompanyName(ctx.tenantId);
  const v = buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    referenceNo: `MOV-${ctx.instanceId.slice(-8).toUpperCase()}`,
    details: ctx.workflowName,
    portalPath: ctx.portalPath || "/panel/movements",
    cancellationReason: reason,
    extra: ctx.extra,
  });
  fireModuleMail(MODULE, ctx.tenantId, "REQUEST_CANCELLED", recipientEmail, v, {
    referenceId: ctx.instanceId,
  });
}

/** İş akışları modülü aynı motoru kullanır */
export const fireWorkflowsMail = {
  requestSubmitted: fireWorkflowRequestSubmitted,
  approved: fireWorkflowApproved,
  rejected: fireWorkflowRejected,
  cancelled: fireWorkflowCancelled,
};

const WORKFLOW_MODULE = "workflows";

export async function fireWorkflowSlaReminder(
  ctx: WorkflowMailContext & { assigneeName?: string; actionUrl?: string; daysOverdue?: string },
  assigneeEmail: string | null | undefined
) {
  if (!assigneeEmail) return;
  const companyName = await getCompanyName(ctx.tenantId);
  const v = buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    manager: ctx.assigneeName
      ? { firstName: ctx.assigneeName, lastName: "", email: assigneeEmail }
      : undefined,
    referenceNo: `WF-${ctx.instanceId.slice(-8).toUpperCase()}`,
    details: `${ctx.workflowName} · ${ctx.stepName || "Görev"}`,
    portalPath: ctx.actionUrl || ctx.portalPath || "/panel/workflows",
    extra: {
      workflow_name: ctx.workflowName,
      step_name: ctx.stepName || "",
      step_order: ctx.daysOverdue || "3+",
      ...(ctx.extra || {}),
    },
  });
  fireModuleMail(WORKFLOW_MODULE, ctx.tenantId, "REMINDER", assigneeEmail, v, {
    referenceId: ctx.instanceId,
  });
}

export async function fireWorkflowIntervalReminder(
  ctx: WorkflowMailContext & { assigneeName?: string; actionUrl?: string },
  assigneeEmail: string | null | undefined
) {
  if (!assigneeEmail) return;
  await fireWorkflowSlaReminder(ctx, assigneeEmail);
}
