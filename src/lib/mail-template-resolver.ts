import { prisma } from "@/lib/prisma";
import {
  getLeaveMailCatalogEntry,
  LEAVE_MAIL_CATALOG,
  SYSTEM_MAIL_TENANT_ID,
} from "@/lib/mail-catalog/leave";
import { renderTemplateVariables } from "@/lib/mail-render";

export type ResolvedMailTemplate = {
  type: string;
  subject: string;
  body: string;
  bodyHtml: string;
  source: "tenant" | "system" | "catalog";
  isCustomized: boolean;
  isActive: boolean;
};

export async function resolveLeaveMailTemplate(
  tenantId: string,
  type: string
): Promise<ResolvedMailTemplate | null> {
  const catalog = getLeaveMailCatalogEntry(type);

  const tenantRow = await prisma.leaveMailTemplate.findUnique({
    where: { tenantId_type: { tenantId, type } },
  });

  const systemRow =
    tenantId === SYSTEM_MAIL_TENANT_ID
      ? null
      : await prisma.leaveMailTemplate.findUnique({
          where: { tenantId_type: { tenantId: SYSTEM_MAIL_TENANT_ID, type } },
        });

  const activeRow = tenantRow ?? systemRow;

  if (!activeRow && !catalog) return null;

  const subject = activeRow?.subject ?? catalog!.subject;
  const body = activeRow?.body ?? catalog!.body;
  const bodyHtml = activeRow?.bodyHtml ?? catalog!.bodyHtml;

  return {
    type,
    subject,
    body,
    bodyHtml,
    source: tenantRow ? "tenant" : systemRow ? "system" : "catalog",
    isCustomized: !!tenantRow,
    isActive: activeRow?.isActive ?? true,
  };
}

export async function listLeaveMailTemplatesForTenant(tenantId: string) {
  const [tenantRows, systemRows] = await Promise.all([
    prisma.leaveMailTemplate.findMany({ where: { tenantId } }),
    tenantId === SYSTEM_MAIL_TENANT_ID
      ? []
      : prisma.leaveMailTemplate.findMany({ where: { tenantId: SYSTEM_MAIL_TENANT_ID } }),
  ]);

  return LEAVE_MAIL_CATALOG.map((entry) => {
    const tenantOverride = tenantRows.find((r) => r.type === entry.type);
    const systemRow = systemRows.find((r) => r.type === entry.type);
    const effective = tenantOverride ?? systemRow;

    return {
      type: entry.type,
      label: entry.label,
      stage: entry.stage,
      recipient: entry.recipient,
      description: entry.description,
      variables: entry.variables,
      subject: effective?.subject ?? entry.subject,
      body: effective?.body ?? entry.body,
      bodyHtml: effective?.bodyHtml ?? entry.bodyHtml,
      isActive: effective?.isActive ?? true,
      source: tenantOverride ? "tenant" : systemRow ? "system" : "catalog",
      isCustomized: !!tenantOverride,
      id: effective?.id ?? null,
    };
  });
}

export function renderMailContent(
  template: Pick<ResolvedMailTemplate, "subject" | "body" | "bodyHtml">,
  variables: Record<string, string | number | undefined | null>,
  footer?: string | null
) {
  const vars = Object.fromEntries(
    Object.entries(variables).map(([k, v]) => [k, v == null ? "" : String(v)])
  ) as Record<string, string>;

  let subject = renderTemplateVariables(template.subject, vars);
  let body = renderTemplateVariables(template.body, vars);
  let bodyHtml = renderTemplateVariables(template.bodyHtml, vars);

  if (footer?.trim()) {
    body += `\n\n---\n${footer}`;
    bodyHtml += `<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" /><p style="color:#64748b;font-size:13px;">${footer.replace(/\n/g, "<br>")}</p>`;
  }

  return { subject, body, bodyHtml };
}

export async function ensureSystemLeaveMailTemplates() {
  for (const entry of LEAVE_MAIL_CATALOG) {
    await prisma.leaveMailTemplate.upsert({
      where: {
        tenantId_type: { tenantId: SYSTEM_MAIL_TENANT_ID, type: entry.type },
      },
      update: {
        subject: entry.subject,
        body: entry.body,
        bodyHtml: entry.bodyHtml,
        isGlobal: true,
        isActive: true,
      },
      create: {
        tenantId: SYSTEM_MAIL_TENANT_ID,
        type: entry.type,
        subject: entry.subject,
        body: entry.body,
        bodyHtml: entry.bodyHtml,
        isGlobal: true,
        isActive: true,
      },
    });
  }
}
