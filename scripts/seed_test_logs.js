import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
  if (!admin) {
    console.log("Super admin not found.");
    return;
  }

  const tenant = await prisma.tenant.findFirst({ where: { slug: "ahmet-corp" } });
  if (!tenant) {
    console.log("Tenant not found.");
    return;
  }

  await prisma.systemLog.createMany({
    data: [
      {
        tenantId: tenant.id,
        userId: admin.id,
        type: "DEBUG",
        level: "BASIC",
        data: JSON.stringify({ message: "Sistem başlangıç kontrolü yapıldı", status: "OK", modules: ["leave", "payroll"] }),
        sessionId: "test-session-1"
      },
      {
        tenantId: tenant.id,
        userId: admin.id,
        type: "ERROR",
        level: "error",
        data: JSON.stringify({ error: "Excel dışa aktarma servisi zaman aşımına uğradı", code: "TIMEOUT_504", details: "Memory limit exceeded on worker" }),
        sessionId: "test-session-1"
      },
      {
        tenantId: tenant.id,
        userId: admin.id,
        type: "AUDIT",
        level: "BASIC",
        data: JSON.stringify({ action: "BULK_UPDATE_MENU_ORDER", affected: "all_tenants", status: "SUCCESS" }),
        sessionId: "test-session-1"
      }
    ]
  });
  console.log("Test logs created.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
