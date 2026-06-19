import { prisma } from "./prisma";
import { ensureTenantLeaveTypes } from "./seed-leave";

/**
 * Yeni şirket için varsayılan departman, pozisyon ve izin türlerini oluşturur.
 */
export async function seedTenantDefaults(tenantId: string) {
  const departments = [
    { name: "Yönetim", code: "YON" },
    { name: "İnsan Kaynakları", code: "IK" },
    { name: "Bilgi Teknolojileri", code: "BT" },
    { name: "Muhasebe ve Finans", code: "MUH" },
    { name: "Satış ve Pazarlama", code: "SAT" },
    { name: "Operasyon", code: "OPR" },
  ];

  for (const dept of departments) {
    await prisma.department.upsert({
      where: { tenantId_name: { tenantId, name: dept.name } },
      update: {},
      create: { tenantId, name: dept.name, code: dept.code, isActive: true },
    });
  }

  const positions = [
    { name: "Genel Müdür", level: 10 },
    { name: "Müdür", level: 8 },
    { name: "Takım Lideri", level: 6 },
    { name: "Uzman", level: 4 },
    { name: "Asistan", level: 2 },
  ];

  for (const pos of positions) {
    await prisma.position.upsert({
      where: { tenantId_name: { tenantId, name: pos.name } },
      update: {},
      create: { tenantId, name: pos.name, level: pos.level, isActive: true },
    });
  }

  await ensureTenantLeaveTypes(tenantId);

  return true;
}
