const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const bcrypt = require("bcryptjs");

async function main() {
  console.log("Test ortamı hazırlanıyor...");

  // 1. Şirket (Tenant) Oluştur
  let tenant = await prisma.tenant.findFirst({ where: { slug: "teknopark" } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Teknopark A.Ş.",
        slug: "teknopark",
        isActive: true
      }
    });
    console.log("Teknopark şirketi oluşturuldu.");
  }

  // 2. İzin Konfigürasyonu
  let config = await prisma.leaveConfig.findUnique({ where: { tenantId: tenant.id } });
  if (!config) {
    config = await prisma.leaveConfig.create({
      data: {
        tenantId: tenant.id,
        allowPastLeaveCancellation: false
      }
    });
  }

  // 3. İzin Türü Oluştur
  let leaveType = await prisma.leaveType.findFirst({ where: { tenantId: tenant.id, code: "ANNUAL_PAID" } });
  if (!leaveType) {
    leaveType = await prisma.leaveType.create({
      data: {
        tenantId: tenant.id,
        name: "Yıllık Ücretli İzin",
        code: "ANNUAL_PAID",
        color: "#4f46e5",
        isActive: true
      }
    });
  }

  // 4. User ve Employee Oluştur (Melis Yılmaz)
  const email = "melis.yilmaz@teknopark.com";
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const passwordHash = await bcrypt.hash("123456", 10);
    user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: email,
        username: "melisyilmaz",
        passwordHash: passwordHash,
        firstName: "Melis",
        lastName: "Yılmaz",
        role: "EMPLOYEE",
        isAlsoEmployee: true
      }
    });
    console.log("Melis Yılmaz kullanıcısı oluşturuldu. Şifre: 123456");
  }

  let employee = await prisma.employee.findFirst({ where: { email } });
  if (!employee) {
    employee = await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        firstName: "Melis",
        lastName: "Yılmaz",
        email: email,
        department: "Yazılım Geliştirme",
        hireDate: new Date("2022-01-01"),
        employmentStatus: "ACTIVE"
      }
    });
  }

  // 5. Bakiye
  await prisma.leaveBalance.upsert({
    where: { 
      tenantId_employeeId_leaveTypeCode_year: { 
        tenantId: tenant.id, 
        employeeId: employee.id, 
        leaveTypeCode: "ANNUAL_PAID", 
        year: 2026 
      } 
    },
    update: {},
    create: {
      tenantId: tenant.id,
      employeeId: employee.id,
      leaveTypeCode: "ANNUAL_PAID",
      year: 2026,
      entitledDays: 20,
      usedDays: 0,
      pendingDays: 0,
      carriedOverDays: 10
    }
  });

  // 6. İzin Talepleri (Her aşamadan 5'er adet)
  const statuses = [
    { status: "PENDING", isSigned: false },
    { status: "APPROVED", isSigned: false },
    { status: "COMPLETED", isSigned: true },
    { status: "CANCELLED", isSigned: false },
    { status: "REJECTED", isSigned: false }
  ];

  const reasons = ["Aile ziyareti", "Şahsi işler", "Dinlenme", "Seyahat", "Özel gün"];

  for (const s of statuses) {
    for (let i = 1; i <= 5; i++) {
      const days = Math.floor(Math.random() * 3) + 1;
      
      // Ay kilidi testi için bazılarını geçmişe koyalım
      const isPast = (s.status === "COMPLETED" || i === 1);
      const start = new Date();
      if (isPast) {
        start.setMonth(start.getMonth() - 1);
      } else {
        start.setDate(start.getDate() + (i * 7));
      }
      
      const end = new Date(start);
      end.setDate(end.getDate() + days);

      await prisma.leaveRequest.create({
        data: {
          tenantId: tenant.id,
          employeeId: employee.id,
          leaveTypeId: leaveType.id,
          leaveTypeCode: leaveType.code,
          startDate: start,
          endDate: end,
          workingDays: days,
          status: s.status,
          reason: reasons[i-1],
          isSignedFormReceived: s.isSigned,
          signedFormReceivedAt: s.isSigned ? new Date() : null,
          isCancelFormReceived: false,
          cancellationReason: s.status === "CANCELLED" ? "Şahsi bir durum nedeniyle iptal talebi." : null,
          cancelledAt: s.status === "CANCELLED" ? new Date() : null,
          cancelledBy: s.status === "CANCELLED" ? user.id : null
        }
      });
    }
    console.log(`${s.status} statüsünde 5 adet eklendi.`);
  }

  console.log("\n✅ Melis Yılmaz için test verileri hazır!");
}

main().finally(() => prisma.$disconnect());
