import { prisma } from "@/lib/prisma";
import {
  getMailCatalogEntry,
  getModuleMailCatalog,
  SYSTEM_MAIL_TENANT_ID,
} from "@/lib/mail-catalog";
import { renderTemplateVariables } from "@/lib/mail-render";
import { sendMail, SmtpSettings } from "@/lib/mailer";
import { ensureSystemMailTenant } from "@/lib/mail-studio/system-tenant";

export type ResolvedMailTemplate = {
  module: string;
  type: string;
  subject: string;
  body: string;
  bodyHtml: string;
  source: "tenant" | "system" | "catalog" | "legacy";
  isCustomized: boolean;
  isActive: boolean;
};

function parseSmtp(raw: string | null | undefined): SmtpSettings | null {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed?.host ? parsed : null;
  } catch {
    return null;
  }
}

async function resolveLegacyLeaveTemplate(tenantId: string, type: string) {
  const tenantRow = await prisma.leaveMailTemplate.findUnique({
    where: { tenantId_type: { tenantId, type } },
  });
  const systemRow =
    tenantId === SYSTEM_MAIL_TENANT_ID
      ? null
      : await prisma.leaveMailTemplate.findUnique({
          where: { tenantId_type: { tenantId: SYSTEM_MAIL_TENANT_ID, type } },
        });
  const row = tenantRow ?? systemRow;
  if (!row) return null;
  return {
    subject: row.subject,
    body: row.body,
    bodyHtml: row.bodyHtml ?? "",
    isActive: row.isActive,
    source: tenantRow ? ("tenant" as const) : ("system" as const),
    isCustomized: !!tenantRow,
  };
}

export async function resolveMailTemplate(
  module: string,
  tenantId: string,
  type: string
): Promise<ResolvedMailTemplate | null> {
  const catalog = getMailCatalogEntry(module, type);

  const tenantRow = await prisma.unifiedMailTemplate.findUnique({
    where: { module_tenantId_type: { module, tenantId, type } },
  });

  const systemRow =
    tenantId === SYSTEM_MAIL_TENANT_ID
      ? null
      : await prisma.unifiedMailTemplate.findUnique({
          where: {
            module_tenantId_type: { module, tenantId: SYSTEM_MAIL_TENANT_ID, type },
          },
        });

  let activeRow = tenantRow ?? systemRow;
  let source: ResolvedMailTemplate["source"] = tenantRow
    ? "tenant"
    : systemRow
      ? "system"
      : "catalog";

  if (!activeRow && module === "leave") {
    const legacy = await resolveLegacyLeaveTemplate(tenantId, type);
    if (legacy) {
      return {
        module,
        type,
        subject: legacy.subject,
        body: legacy.body,
        bodyHtml: legacy.bodyHtml,
        source: legacy.isCustomized ? "tenant" : "legacy",
        isCustomized: legacy.isCustomized,
        isActive: legacy.isActive,
      };
    }
  }

  if (!activeRow && !catalog) return null;

  return {
    module,
    type,
    subject: activeRow?.subject ?? catalog!.subject,
    body: activeRow?.body ?? catalog!.body,
    bodyHtml: activeRow?.bodyHtml ?? catalog!.bodyHtml,
    source,
    isCustomized: !!tenantRow,
    isActive: activeRow?.isActive ?? true,
  };
}

export async function listMailTemplatesForTenant(module: string, tenantId: string) {
  const catalog = getModuleMailCatalog(module);
  if (!catalog.length) return [];

  let tenantRows: Awaited<ReturnType<typeof prisma.unifiedMailTemplate.findMany>> = [];
  let systemRows: Awaited<ReturnType<typeof prisma.unifiedMailTemplate.findMany>> = [];
  let legacyRows: Awaited<ReturnType<typeof prisma.leaveMailTemplate.findMany>> = [];

  try {
    [tenantRows, systemRows] = await Promise.all([
      prisma.unifiedMailTemplate.findMany({ where: { module, tenantId } }),
      tenantId === SYSTEM_MAIL_TENANT_ID
        ? []
        : prisma.unifiedMailTemplate.findMany({
            where: { module, tenantId: SYSTEM_MAIL_TENANT_ID },
          }),
    ]);

    legacyRows =
      module === "leave" && tenantId !== SYSTEM_MAIL_TENANT_ID
        ? await prisma.leaveMailTemplate.findMany({ where: { tenantId } })
        : [];
  } catch (err) {
    console.error("[mail-studio] template DB read failed, using catalog only:", err);
  }

  return catalog.map((entry) => {
    const tenantOverride = tenantRows.find((r) => r.type === entry.type);
    const systemRow = systemRows.find((r) => r.type === entry.type);
    const legacyOverride = legacyRows.find((r) => r.type === entry.type);
    const effective = tenantOverride ?? systemRow ?? legacyOverride;

    let source = "catalog";
    if (tenantOverride) source = "tenant";
    else if (systemRow) source = "system";
    else if (legacyOverride) source = "tenant";

    return {
      type: entry.type,
      label: entry.label,
      stage: entry.stage,
      recipient: entry.recipient,
      description: entry.description,
      variables: entry.variables,
      subject: effective?.subject ?? entry.subject,
      body: effective?.body ?? entry.body,
      bodyHtml: effective?.bodyHtml ?? entry.bodyHtml ?? "",
      isActive: effective?.isActive ?? true,
      source,
      isCustomized: !!tenantOverride || !!legacyOverride,
      id: effective?.id ?? null,
    };
  });
}

export function renderMailContent(
  template: Pick<ResolvedMailTemplate, "subject" | "body" | "bodyHtml">,
  variables: Record<string, string | number | undefined | null>,
  footer?: string | null,
  kvkkNotice?: string | null
) {
  const vars = Object.fromEntries(
    Object.entries(variables).map(([k, v]) => [k, v == null ? "" : String(v)])
  ) as Record<string, string>;

  let subject = renderTemplateVariables(template.subject, vars);
  let body = renderTemplateVariables(template.body, vars);
  let bodyHtml = renderTemplateVariables(template.bodyHtml, vars);

  const legalFooter = kvkkNotice?.trim() || footer?.trim();
  if (legalFooter) {
    body += `\n\n---\n${legalFooter}`;
    bodyHtml += `<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" /><p style="color:#64748b;font-size:13px;">${legalFooter.replace(/\n/g, "<br>")}</p>`;
  } else if (footer?.trim()) {
    body += `\n\n---\n${footer}`;
    bodyHtml += `<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" /><p style="color:#64748b;font-size:13px;">${footer.replace(/\n/g, "<br>")}</p>`;
  }

  return { subject, body, bodyHtml };
}

export async function ensureSystemMailTemplates(module?: string) {
  await ensureSystemMailTenant();
  const { ALL_MODULE_MAIL_CATALOG } = await import("@/lib/mail-catalog/all-modules");
  const entries = module
    ? ALL_MODULE_MAIL_CATALOG.filter((e) => e.module === module)
    : ALL_MODULE_MAIL_CATALOG;

  for (const entry of entries) {
    await prisma.unifiedMailTemplate.upsert({
      where: {
        module_tenantId_type: {
          module: entry.module,
          tenantId: SYSTEM_MAIL_TENANT_ID,
          type: entry.type,
        },
      },
      update: {
        subject: entry.subject,
        body: entry.body,
        bodyHtml: entry.bodyHtml,
        isGlobal: true,
        isActive: true,
      },
      create: {
        module: entry.module,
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

export async function getTenantMailSettings(tenantId: string) {
  const unified = await prisma.tenantMailSettings.findUnique({ where: { tenantId } });
  if (unified) return unified;

  if (tenantId !== SYSTEM_MAIL_TENANT_ID) {
    const leaveSettings = await prisma.leaveMailSettings.findUnique({ where: { tenantId } });
    if (leaveSettings) {
      return {
        enableMails: leaveSettings.enableMails,
        testModeActive: leaveSettings.testModeActive,
        automationPolicy: "AUTO",
        corporateFooter: leaveSettings.corporateFooter,
        kvkkNotice: null as string | null,
      };
    }
  }

  return {
    enableMails: true,
    testModeActive: true,
    automationPolicy: "AUTO",
    corporateFooter: "",
    kvkkNotice: null as string | null,
  };
}

export async function upsertTenantMailSettings(
  tenantId: string,
  data: {
    enableMails?: boolean;
    testModeActive?: boolean;
    automationPolicy?: string;
    corporateFooter?: string | null;
    kvkkNotice?: string | null;
  }
) {
  return prisma.tenantMailSettings.upsert({
    where: { tenantId },
    update: data,
    create: {
      tenantId,
      enableMails: data.enableMails ?? true,
      testModeActive: data.testModeActive ?? true,
      automationPolicy: data.automationPolicy ?? "AUTO",
      corporateFooter: data.corporateFooter ?? "",
      kvkkNotice: data.kvkkNotice ?? null,
    },
  });
}

export type SendModuleMailOptions = {
  forceRealSend?: boolean;
  bypassAutomation?: boolean;
  referenceId?: string;
  cc?: string;
};

export async function sendModuleMail(
  module: string,
  tenantId: string,
  type: string,
  recipient: string,
  variables: Record<string, string | number | undefined | null>,
  options?: SendModuleMailOptions
) {
  const settings = await getTenantMailSettings(tenantId);
  if (!settings.enableMails) return { status: "DISABLED" };

  const template = await resolveMailTemplate(module, tenantId, type);
  if (!template || !template.isActive) return { status: "NO_TEMPLATE" };

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { name: true, smtpSettings: true },
  });

  const { subject, body, bodyHtml } = renderMailContent(
    template,
    {
      ...variables,
      company_name: variables.company_name ?? tenant?.name ?? "Şirket",
      kvkk_url: variables.kvkk_url ?? "{{kvkk_url}}",
      hr_email: variables.hr_email ?? "ik@sirket.com",
      hr_phone: variables.hr_phone ?? "",
    },
    settings.corporateFooter,
    settings.kvkkNotice
  );

  const useRealSmtp = options?.forceRealSend === true;
  const testMode = settings.testModeActive && !useRealSmtp;

  if (testMode) {
    await prisma.mailDeliveryLog.create({
      data: {
        tenantId,
        module,
        type,
        recipient,
        subject,
        body: `${body}\n\n--- HTML ---\n${bodyHtml}`,
        status: "PENDING_PREVIEW",
      },
    });
    return { status: "PREVIEW_READY", message: "Mail önizleme modunda kaydedildi." };
  }

  const smtp = parseSmtp(tenant?.smtpSettings);
  const result = await sendMail(recipient, subject, bodyHtml, smtp, options?.cc);

  await prisma.mailDeliveryLog.create({
    data: {
      tenantId,
      module,
      type,
      recipient,
      subject,
      body: result.simulated ? `${body}\n\n[SIMÜLE]` : body,
      status: result.success ? (result.simulated ? "SIMULATED" : "SENT") : "FAILED",
      error: result.error,
    },
  });

  return {
    status: result.success ? (result.simulated ? "SIMULATED" : "SENT") : "FAILED",
    message: result.error,
  };
}

export async function resetModuleTemplates(
  module: string,
  tenantId: string,
  type?: string
) {
  if (type) {
    await prisma.unifiedMailTemplate.deleteMany({
      where: { module, tenantId, type, isGlobal: false },
    });
    if (module === "leave") {
      await prisma.leaveMailTemplate.deleteMany({
        where: { tenantId, type, isGlobal: false },
      });
    }
  } else {
    await prisma.unifiedMailTemplate.deleteMany({
      where: { module, tenantId, isGlobal: false },
    });
    if (module === "leave") {
      await prisma.leaveMailTemplate.deleteMany({
        where: { tenantId, isGlobal: false },
      });
    }
  }
}
