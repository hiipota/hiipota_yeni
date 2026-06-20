/**
 * Tüm modül mail şablonlarını ve tetik kurallarını SYSTEM tenant'a seed eder.
 * Kullanım: npx tsx scripts/seed_all_mail_templates.ts
 */
import { PrismaClient } from "@prisma/client";
import { ALL_MODULE_MAIL_CATALOG } from "../src/lib/mail-catalog/all-modules";
import { getCatalogTriggerDefaults } from "../src/lib/mail-studio/trigger-defaults";

const SYSTEM_TENANT_ID = "SYSTEM";
const prisma = new PrismaClient();

async function ensureSystemTenant() {
  const existing = await prisma.tenant.findUnique({ where: { id: SYSTEM_TENANT_ID } });
  if (existing) return existing;
  return prisma.tenant.create({
    data: {
      id: SYSTEM_TENANT_ID,
      slug: "system-mail-defaults",
      name: "Sistem Varsayılanları",
      isActive: true,
      activeModules: "[]",
      settingsJson: "{}",
    },
  });
}

async function main() {
  await ensureSystemTenant();
  console.log(`Seeding ${ALL_MODULE_MAIL_CATALOG.length} mail templates + triggers…`);

  for (const entry of ALL_MODULE_MAIL_CATALOG) {
    await prisma.unifiedMailTemplate.upsert({
      where: {
        module_tenantId_type: {
          module: entry.module,
          tenantId: SYSTEM_TENANT_ID,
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
        tenantId: SYSTEM_TENANT_ID,
        type: entry.type,
        subject: entry.subject,
        body: entry.body,
        bodyHtml: entry.bodyHtml,
        isGlobal: true,
        isActive: true,
      },
    });

    const trigger = getCatalogTriggerDefaults(entry.module, entry.type);
    await prisma.mailTriggerRule.upsert({
      where: {
        module_tenantId_type: {
          module: entry.module,
          tenantId: SYSTEM_TENANT_ID,
          type: entry.type,
        },
      },
      update: {
        autoSend: trigger.autoSend,
        delayMinutes: trigger.delayMinutes,
        repeatHours: trigger.repeatHours,
        isGlobal: true,
      },
      create: {
        module: entry.module,
        tenantId: SYSTEM_TENANT_ID,
        type: entry.type,
        autoSend: trigger.autoSend,
        delayMinutes: trigger.delayMinutes,
        repeatHours: trigger.repeatHours,
        isGlobal: true,
      },
    });
  }

  const byModule = ALL_MODULE_MAIL_CATALOG.reduce(
    (acc, e) => {
      acc[e.module] = (acc[e.module] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  console.log("Tamamlandı. Modül bazında:");
  for (const [mod, count] of Object.entries(byModule).sort()) {
    console.log(`  ${mod}: ${count}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
