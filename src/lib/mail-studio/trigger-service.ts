import { prisma } from "@/lib/prisma";
import { ALL_MODULE_MAIL_CATALOG } from "@/lib/mail-catalog/all-modules";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";
import {
  AutomationPolicy,
  effectiveAutoSend,
  getCatalogTriggerDefaults,
} from "@/lib/mail-studio/trigger-defaults";
import { sendModuleMail, getTenantMailSettings } from "@/lib/mail-studio/service";
import { ensureSystemMailTenant } from "@/lib/mail-studio/system-tenant";

export type ResolvedTriggerRule = {
  autoSend: boolean;
  delayMinutes: number;
  repeatHours: number | null;
  source: "tenant" | "system" | "catalog";
  effectiveAutoSend: boolean;
};

export async function resolveTriggerRule(
  module: string,
  tenantId: string,
  type: string,
  policy?: AutomationPolicy
): Promise<ResolvedTriggerRule> {
  const catalog = getCatalogTriggerDefaults(module, type);

  const [tenantRule, systemRule, settings] = await Promise.all([
    tenantId === SYSTEM_MAIL_TENANT_ID
      ? null
      : prisma.mailTriggerRule.findUnique({
          where: { module_tenantId_type: { module, tenantId, type } },
        }),
    prisma.mailTriggerRule.findUnique({
      where: {
        module_tenantId_type: { module, tenantId: SYSTEM_MAIL_TENANT_ID, type },
      },
    }),
    policy
      ? Promise.resolve({ automationPolicy: policy })
      : tenantId === SYSTEM_MAIL_TENANT_ID
        ? Promise.resolve({ automationPolicy: "CUSTOM" as AutomationPolicy })
        : getTenantMailSettings(tenantId).then((s) => ({
            automationPolicy: (s.automationPolicy ?? "AUTO") as AutomationPolicy,
          })),
  ]);

  const row = tenantRule ?? systemRule;
  const autoSend = row?.autoSend ?? catalog.autoSend;
  const delayMinutes = row?.delayMinutes ?? catalog.delayMinutes;
  const repeatHours = row?.repeatHours ?? catalog.repeatHours;

  const automationPolicy = (settings.automationPolicy ?? "AUTO") as AutomationPolicy;

  return {
    autoSend,
    delayMinutes,
    repeatHours,
    source: tenantRule ? "tenant" : systemRule ? "system" : "catalog",
    effectiveAutoSend: effectiveAutoSend(automationPolicy, autoSend),
  };
}

export async function ensureSystemTriggerRules(module?: string) {
  await ensureSystemMailTenant();
  const entries = module
    ? ALL_MODULE_MAIL_CATALOG.filter((e) => e.module === module)
    : ALL_MODULE_MAIL_CATALOG;

  for (const entry of entries) {
    const defaults = getCatalogTriggerDefaults(entry.module, entry.type);
    await prisma.mailTriggerRule.upsert({
      where: {
        module_tenantId_type: {
          module: entry.module,
          tenantId: SYSTEM_MAIL_TENANT_ID,
          type: entry.type,
        },
      },
      update: {
        autoSend: defaults.autoSend,
        delayMinutes: defaults.delayMinutes,
        repeatHours: defaults.repeatHours,
        isGlobal: true,
      },
      create: {
        module: entry.module,
        tenantId: SYSTEM_MAIL_TENANT_ID,
        type: entry.type,
        autoSend: defaults.autoSend,
        delayMinutes: defaults.delayMinutes,
        repeatHours: defaults.repeatHours,
        isGlobal: true,
      },
    });
  }
}

export async function upsertTriggerRule(
  module: string,
  tenantId: string,
  type: string,
  data: { autoSend?: boolean; delayMinutes?: number; repeatHours?: number | null }
) {
  return prisma.mailTriggerRule.upsert({
    where: { module_tenantId_type: { module, tenantId, type } },
    update: {
      autoSend: data.autoSend,
      delayMinutes: data.delayMinutes,
      repeatHours: data.repeatHours,
      isGlobal: tenantId === SYSTEM_MAIL_TENANT_ID,
    },
    create: {
      module,
      tenantId,
      type,
      autoSend: data.autoSend ?? true,
      delayMinutes: data.delayMinutes ?? 0,
      repeatHours: data.repeatHours ?? null,
      isGlobal: tenantId === SYSTEM_MAIL_TENANT_ID,
    },
  });
}

export async function resetTriggerRules(module: string, tenantId: string, type?: string) {
  const where: { tenantId: string; module?: string; type?: string } = { tenantId };
  if (module) where.module = module;
  if (type) where.type = type;
  await prisma.mailTriggerRule.deleteMany({ where });
}

export type TriggerModuleMailOptions = {
  forceRealSend?: boolean;
  bypassAutomation?: boolean;
  referenceId?: string;
};

/** Otomasyon kurallarına göre gönderir, gecikmeli ise kuyruğa alır */
export async function triggerModuleMail(
  module: string,
  tenantId: string,
  type: string,
  recipient: string,
  variables: Record<string, string | number | undefined | null>,
  options?: TriggerModuleMailOptions
) {
  if (options?.bypassAutomation || options?.forceRealSend) {
    return sendModuleMail(module, tenantId, type, recipient, variables, {
      forceRealSend: options.forceRealSend,
      referenceId: options.referenceId,
    });
  }

  const rule = await resolveTriggerRule(module, tenantId, type);
  if (!rule.effectiveAutoSend) {
    await prisma.mailDeliveryLog.create({
      data: {
        tenantId,
        module,
        type,
        recipient,
        subject: `[ATLANDI] ${type}`,
        body: "Otomasyon politikası veya şablon ayarı nedeniyle gönderilmedi.",
        status: "SKIPPED",
      },
    });
    return { status: "SKIPPED", message: "Otomatik gönderim kapalı." };
  }

  if (rule.delayMinutes > 0) {
    const scheduledAt = new Date(Date.now() + rule.delayMinutes * 60_000);
    await prisma.mailSendQueue.create({
      data: {
        tenantId,
        module,
        type,
        recipient,
        variablesJson: JSON.stringify(variables),
        referenceId: options?.referenceId ?? null,
        scheduledAt,
        status: "PENDING",
      },
    });
    return {
      status: "QUEUED",
      message: `${rule.delayMinutes} dakika sonra gönderilmek üzere kuyruğa alındı.`,
    };
  }

  return sendModuleMail(module, tenantId, type, recipient, variables, {
    referenceId: options?.referenceId,
  });
}

/** Cron / zamanlanmış görev — vadesi gelen kuyruk kayıtlarını işler */
export async function processMailSendQueue(limit = 50) {
  const now = new Date();
  const pending = await prisma.mailSendQueue.findMany({
    where: { status: "PENDING", scheduledAt: { lte: now } },
    take: limit,
    orderBy: { scheduledAt: "asc" },
  });

  let sent = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const variables = JSON.parse(item.variablesJson) as Record<string, string>;
      const result = await sendModuleMail(
        item.module,
        item.tenantId,
        item.type,
        item.recipient,
        variables,
        { referenceId: item.referenceId ?? undefined }
      );

      if (result.status === "SENT" || result.status === "SIMULATED" || result.status === "PREVIEW_READY") {
        await prisma.mailSendQueue.update({
          where: { id: item.id },
          data: { status: "SENT", sentAt: new Date() },
        });
        sent++;
      } else {
        await prisma.mailSendQueue.update({
          where: { id: item.id },
          data: {
            status: item.attempts >= 2 ? "FAILED" : "PENDING",
            attempts: item.attempts + 1,
            error: result.message ?? result.status,
            scheduledAt: new Date(Date.now() + 15 * 60_000),
          },
        });
        failed++;
      }
    } catch (e: any) {
      await prisma.mailSendQueue.update({
        where: { id: item.id },
        data: {
          status: "FAILED",
          error: e.message,
          attempts: item.attempts + 1,
        },
      });
      failed++;
    }
  }

  return { processed: pending.length, sent, failed };
}
