import { prisma } from "@/lib/prisma";
import { ALL_MODULE_MAIL_CATALOG } from "@/lib/mail-catalog/all-modules";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";
import { upsertTenantMailSettings } from "@/lib/mail-studio/service";
import { getCatalogTriggerDefaults } from "@/lib/mail-studio/trigger-defaults";
import { upsertTriggerRule, resetTriggerRules } from "@/lib/mail-studio/trigger-service";

export type MailAutomationProfileId = "FULL_AUTO" | "ESSENTIAL_ONLY" | "FULLY_MANUAL";

export const MAIL_AUTOMATION_PROFILES: {
  id: MailAutomationProfileId;
  label: string;
  description: string;
  policy: "AUTO" | "MANUAL" | "CUSTOM";
}[] = [
  {
    id: "FULL_AUTO",
    label: "Tam Otomatik",
    description: "Tüm mail türleri (İK bilgilendirme, anket daveti dahil) otomatik gider.",
    policy: "AUTO",
  },
  {
    id: "ESSENTIAL_ONLY",
    label: "Sadece Zorunlu",
    description: "Onay, red, iptal ve yasal zorunlu bildirimler; İK/anket mailleri kapalı.",
    policy: "CUSTOM",
  },
  {
    id: "FULLY_MANUAL",
    label: "Tamamen Manuel",
    description: "Hiçbir mail otomatik gitmez; ekip kendi arasında koordine olur.",
    policy: "MANUAL",
  },
];

export async function applyMailAutomationProfile(
  tenantId: string,
  profileId: MailAutomationProfileId
) {
  if (tenantId === SYSTEM_MAIL_TENANT_ID) {
    throw new Error("Sistem kapsamında profil uygulanamaz");
  }

  const profile = MAIL_AUTOMATION_PROFILES.find((p) => p.id === profileId);
  if (!profile) throw new Error("Geçersiz profil");

  await upsertTenantMailSettings(tenantId, { automationPolicy: profile.policy });

  if (profileId === "FULLY_MANUAL") {
    return { profileId, automationPolicy: "MANUAL" };
  }

  await resetTriggerRules("", tenantId);

  if (profileId === "FULL_AUTO") {
    for (const entry of ALL_MODULE_MAIL_CATALOG) {
      const d = getCatalogTriggerDefaults(entry.module, entry.type);
      await upsertTriggerRule(entry.module, tenantId, entry.type, {
        autoSend: true,
        delayMinutes: d.delayMinutes,
        repeatHours: d.repeatHours,
      });
    }
    return { profileId, automationPolicy: "CUSTOM", note: "Tüm türler açık" };
  }

  // ESSENTIAL_ONLY — sistem varsayılanları (catalog defaults)
  for (const entry of ALL_MODULE_MAIL_CATALOG) {
    const d = getCatalogTriggerDefaults(entry.module, entry.type);
    await upsertTriggerRule(entry.module, tenantId, entry.type, {
      autoSend: d.autoSend,
      delayMinutes: d.delayMinutes,
      repeatHours: d.repeatHours,
    });
  }

  return { profileId, automationPolicy: "CUSTOM", note: "Zorunlu türler açık" };
}
