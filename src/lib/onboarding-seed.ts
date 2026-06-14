import { prisma } from "./prisma";

export async function seedTenantDefaults(tenantId: string) {
  // 1. Default Departüments
  const departments = [
    { name: "Yönetim", code: "YON" },
    { name: "İnsan Kaynakları", code: "IK" },
    { name: "Bilgi Teknolojileri", code: "BT" },
    { name: "Muhasebe ve Finans", code: "MUH" },
    { name: "Satış ve Pazarlama", code: "SAT" },
    { name: "Operasyon", code: "OPR" }
  ];

  for (const dept of departments) {
    await prisma.department.upsert({
      where: { tenantId_name: { tenantId, name: dept.name } },
      update: {},
      create: { tenantId, name: dept.name, code: dept.code, isActive: true }
    });
  }

  // 2. Default Positions
  const positions = [
    { name: "Genel Müdür", level: 10 },
    { name: "Müdür", level: 8 },
    { name: "Takım Lideri", level: 6 },
    { name: "Uzman", level: 4 },
    { name: "Asistan", level: 2 }
  ];

  for (const pos of positions) {
    await prisma.position.upsert({
      where: { tenantId_name: { tenantId, name: pos.name } },
      update: {},
      create: { tenantId, name: pos.name, level: pos.level, isActive: true }
    });
  }

  // 3. Default Leave Types
  const leaveTypes = [
    { name: "Yıllık İzin", description: "Yıllık ücretli iİzin", defaultDays: 14, isPaid: true, requiresApproval: true, color: "blue", requireDocument: false },
    { name: "Mazeret İzni", description: "Ksa süreli mazeret izni", defaultDays: 0, isPaid: true, requiresApproval: true, color: "orange", requireDocument: false },
    { name: "Hastalık/Rapor", description: "Sağlık raporuna dayalı iİzin", defaultDays: 0, isPaid: true, requiresApproval: true, color: "red", requireDocument: true },
    { name: "Evlilik İzni", description: "Yasal evlilik izni", defaultDays: 3, isPaid: true, requiresApproval: true, color: "pink", requireDocument: true },
    { name: "Babalık İzni", description: "Yasal babalk izni", defaultDays: 5, isPaid: true, requiresApproval: true, color: "cyan", requireDocument: true },
    { name: "Ölüm İzni", description: "1. derece yakının vefatı", defaultDays: 3, isPaid: true, requiresApproval: true, color: "slate", requireDocument: false }
  ];

  for (const lt of leaveTypes) {
    await prisma.leaveType.create({
      data: {
        tenantId,
        name: lt.name,
        description: lt.description,
        defaultDays: lt.defaultDays,
        isPaid: lt.isPaid,
        requiresApproval: lt.requiresApproval,
        color: lt.color,
        requireDocument: lt.requireDocument
      }
    });
  }

  return true;
}
