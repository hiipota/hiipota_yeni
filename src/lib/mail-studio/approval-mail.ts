import { prisma } from "@/lib/prisma";
import { fireModuleMail } from "@/lib/mail-studio/module-mail";

export type MailPerson = {
  firstName: string;
  lastName: string;
  email?: string | null;
  department?: string | null;
};

function portalBase() {
  return process.env.NEXTAUTH_URL || "";
}

export function employeeFullName(p: MailPerson) {
  return `${p.firstName} ${p.lastName}`.trim();
}

export function formatReferenceNo(module: string, entityId: string) {
  const prefix = module.replace(/_/g, "").slice(0, 3).toUpperCase() || "REF";
  return `${prefix}-${entityId.slice(-8).toUpperCase()}`;
}

export async function getCompanyName(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { name: true },
  });
  return tenant?.name || "Şirket";
}

export async function resolveFirstManager(employeeId: string, tenantId: string) {
  const emp = await prisma.employee.findFirst({
    where: { id: employeeId, tenantId },
    select: { firstManagerId: true, reportingManagerId: true },
  });
  const managerId = emp?.firstManagerId || emp?.reportingManagerId;
  if (!managerId) return null;
  return prisma.employee.findFirst({
    where: { id: managerId, tenantId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      department: true,
    },
  });
}

export async function resolveUserEmail(userId: string | null | undefined) {
  if (!userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  return user?.email ?? null;
}

export function buildApprovalMailVars(opts: {
  companyName: string;
  employee: MailPerson;
  manager?: MailPerson | null;
  referenceNo: string;
  details?: string;
  portalPath?: string;
  extra?: Record<string, string>;
  rejectionReason?: string;
  cancellationReason?: string;
}): Record<string, string> {
  const base = portalBase();
  const path = opts.portalPath || "/panel";
  return {
    employee_name: employeeFullName(opts.employee),
    manager_name: opts.manager ? employeeFullName(opts.manager) : "",
    requester_name: employeeFullName(opts.employee),
    approver_name: opts.manager ? employeeFullName(opts.manager) : "",
    company_name: opts.companyName,
    department_name: opts.employee.department || "",
    reference_no: opts.referenceNo,
    details: opts.details || "",
    date: new Date().toLocaleDateString("tr-TR"),
    portal_url: base,
    action_link: `${base}${path}`,
    approval_link: `${base}${path}`,
    kvkk_url: `${base}/kvkk`,
    hr_email: "ik@ornek.com",
    hr_phone: "",
    rejection_reason: opts.rejectionReason || "",
    cancellation_reason: opts.cancellationReason || "",
    additional_notes: "",
    ...(opts.extra || {}),
  };
}

export type ApprovalMailContext = {
  module: string;
  tenantId: string;
  entityId: string;
  employeeId?: string;
  employee: MailPerson;
  manager?: MailPerson | null;
  companyName?: string;
  details?: string;
  portalPath?: string;
  extra?: Record<string, string>;
  referenceId?: string;
};

async function ctxVars(ctx: ApprovalMailContext) {
  const companyName = ctx.companyName ?? (await getCompanyName(ctx.tenantId));
  return buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    manager: ctx.manager,
    referenceNo: formatReferenceNo(ctx.module, ctx.entityId),
    details: ctx.details,
    portalPath: ctx.portalPath,
    extra: ctx.extra,
  });
}

export async function mailRequestSubmitted(
  ctx: ApprovalMailContext,
  approverEmail: string | null | undefined
) {
  const vars = await ctxVars(ctx);
  fireModuleMail(ctx.module, ctx.tenantId, "REQUEST_SUBMITTED", approverEmail, vars, {
    referenceId: ctx.referenceId || ctx.entityId,
  });
}

export async function mailEmployeeRequestCreated(ctx: ApprovalMailContext) {
  const vars = await ctxVars(ctx);
  fireModuleMail(
    ctx.module,
    ctx.tenantId,
    "EMPLOYEE_REQUEST_CREATED",
    ctx.employee.email,
    vars,
    { referenceId: ctx.referenceId || ctx.entityId }
  );
}

export async function mailApproved(ctx: ApprovalMailContext, recipientEmail: string | null | undefined) {
  const vars = await ctxVars(ctx);
  fireModuleMail(ctx.module, ctx.tenantId, "APPROVED", recipientEmail, vars, {
    referenceId: ctx.referenceId || ctx.entityId,
  });
}

export async function mailRejected(
  ctx: ApprovalMailContext,
  recipientEmail: string | null | undefined,
  rejectionReason?: string
) {
  const companyName = ctx.companyName ?? (await getCompanyName(ctx.tenantId));
  const vars = buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    manager: ctx.manager,
    referenceNo: formatReferenceNo(ctx.module, ctx.entityId),
    details: ctx.details,
    portalPath: ctx.portalPath,
    extra: ctx.extra,
    rejectionReason,
  });
  fireModuleMail(ctx.module, ctx.tenantId, "REQUEST_REJECTED", recipientEmail, vars, {
    referenceId: ctx.referenceId || ctx.entityId,
  });
}

export async function mailCancelled(
  ctx: ApprovalMailContext,
  recipientEmail: string | null | undefined,
  cancellationReason?: string
) {
  const companyName = ctx.companyName ?? (await getCompanyName(ctx.tenantId));
  const vars = buildApprovalMailVars({
    companyName,
    employee: ctx.employee,
    manager: ctx.manager,
    referenceNo: formatReferenceNo(ctx.module, ctx.entityId),
    details: ctx.details,
    portalPath: ctx.portalPath,
    extra: ctx.extra,
    cancellationReason,
  });
  fireModuleMail(ctx.module, ctx.tenantId, "REQUEST_CANCELLED", recipientEmail, vars, {
    referenceId: ctx.referenceId || ctx.entityId,
  });
}

/** Talep oluşturuldu: onaylayıcıya + (isteğe bağlı) çalışana bilgi */
export async function mailOnRequestCreated(
  ctx: ApprovalMailContext,
  opts?: { notifyEmployee?: boolean; approverEmail?: string | null }
) {
  const manager = ctx.manager ?? (ctx.employeeId
    ? await resolveFirstManager(ctx.employeeId, ctx.tenantId)
    : null);
  const approverEmail = opts?.approverEmail ?? manager?.email;
  await mailRequestSubmitted({ ...ctx, manager: manager || ctx.manager }, approverEmail);
  if (opts?.notifyEmployee) {
    await mailEmployeeRequestCreated(ctx);
  }
}
