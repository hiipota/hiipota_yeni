const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // 1. Şirketi bul
  const tenant = await prisma.tenant.findFirst({ where: { slug: "teknopark" } });
  const melis = await prisma.employee.findFirst({ where: { email: "melis.yilmaz@teknopark.com" } });
  
  if (!tenant || !melis) {
    console.log("Kayıtlar eksik!");
    return;
  }

  // 2. Melis'in tüm taleplerini SİL ve YENİDEN OLUŞTUR (Garantili)
  await prisma.leaveRequest.deleteMany({ where: { employeeId: melis.id } });
  console.log("Eski talepler silindi.");

  const leaveType = await prisma.leaveType.findFirst({ where: { tenantId: tenant.id } });

  const statuses = ["PENDING", "APPROVED", "COMPLETED", "CANCELLED", "REJECTED"];
  
  for (const status of statuses) {
    for (let i = 1; i <= 5; i++) {
      await prisma.leaveRequest.create({
        data: {
          tenantId: tenant.id,
          employeeId: melis.id,
          leaveTypeId: leaveType.id,
          leaveTypeCode: leaveType.code,
          startDate: new Date(),
          endDate: new Date(),
          workingDays: i,
          status: status,
          reason: `Test Talebi ${status} #${i}`,
          isSignedFormReceived: status === "COMPLETED",
          isCancelFormReceived: false,
          cancellationReason: status === "CANCELLED" ? "İptal nedeni" : null
        }
      });
    }
  }
  console.log("✅ 25 talep yeniden oluşturuldu.");
}

main().finally(() => prisma.$disconnect());
