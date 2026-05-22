const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // 1. Melis Yılmaz ve Teknopark'ı bul
  const employee = await prisma.employee.findFirst({
    where: { firstName: "Melis", lastName: "Yılmaz" },
    include: { tenant: true }
  });

  if (!employee) {
    console.error("Melis Yılmaz bulunamadı!");
    return;
  }

  const tenantId = employee.tenantId;
  const leaveType = await prisma.leaveType.findFirst({
    where: { tenantId, code: "ANNUAL_PAID" }
  });

  if (!leaveType) {
    console.error("Yıllık izin türü bulunamadı!");
    return;
  }

  const statuses = [
    { status: "PENDING", isSigned: false, isCancelForm: false },
    { status: "APPROVED", isSigned: false, isCancelForm: false },
    { status: "COMPLETED", isSigned: true, isCancelForm: false },
    { status: "CANCELLED", isSigned: false, isCancelForm: false }, // İptal edilmiş ama formu bekleniyor
    { status: "REJECTED", isSigned: false, isCancelForm: false }
  ];

  const reasons = [
    "Aile ziyareti", "Yaz tatili", "Şahsi işler", "Dinlenme", "Sağlık randevusu",
    "Ev tadilatı", "Düğün katılımı", "Kısa mola", "Şehir dışı seyahat", "Özel nedenler"
  ];

  console.log(`${employee.firstName} için test verileri oluşturuluyor...`);

  for (const s of statuses) {
    for (let i = 1; i <= 5; i++) {
      const days = Math.floor(Math.random() * 5) + 1;
      const start = new Date();
      start.setDate(start.getDate() + (Math.random() * 60 - 30)); // -30 ile +30 gün arası
      const end = new Date(start);
      end.setDate(end.getDate() + days);

      await prisma.leaveRequest.create({
        data: {
          tenantId,
          employeeId: employee.id,
          leaveTypeId: leaveType.id,
          leaveTypeCode: leaveType.code,
          startDate: start,
          endDate: end,
          workingDays: days,
          status: s.status,
          reason: reasons[Math.floor(Math.random() * reasons.length)],
          isSignedFormReceived: s.isSigned,
          signedFormReceivedAt: s.isSigned ? new Date() : null,
          isCancelFormReceived: s.isCancelForm,
          cancellationReason: s.status === "CANCELLED" ? "Plan değişikliği nedeniyle iptal ediyorum." : null,
          cancelledAt: s.status === "CANCELLED" ? new Date() : null,
          cancelledBy: s.status === "CANCELLED" ? "system-test" : null
        }
      });
    }
    console.log(`${s.status} statüsünde 5 kayıt oluşturuldu.`);
  }

  console.log("✅ Tüm test verileri başarıyla oluşturuldu.");
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
