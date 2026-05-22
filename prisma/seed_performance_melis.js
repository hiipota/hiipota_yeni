const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: "teknopark" }
  }) || await prisma.tenant.findFirst();

  if (!tenant) {
    console.log("No tenant found");
    return;
  }

  const tenantId = tenant.id;

  // 1. Create realistic employees
  const employeesData = [
    { firstName: "Melis", lastName: "Yılmaz", email: "melis.yilmaz@teknopark.com", department: "Yazılım", title: "Kıdemli Geliştirici", systemCode: 1001 },
    { firstName: "Can", lastName: "Öztürk", email: "can.ozturk@teknopark.com", department: "Yazılım", title: "Full Stack Geliştirici", systemCode: 1002 },
    { firstName: "Selin", lastName: "Aras", email: "selin.aras@teknopark.com", department: "İK", title: "İK Müdürü", systemCode: 1003 },
    { firstName: "Barış", lastName: "Demir", email: "baris.demir@teknopark.com", department: "Yazılım", title: "Takım Lideri", systemCode: 1004 },
    { firstName: "Zeynep", lastName: "Kaya", email: "zeynep.kaya@teknopark.com", department: "Pazarlama", title: "Pazarlama Uzmanı", systemCode: 1005 },
  ];

  for (const emp of employeesData) {
    await prisma.employee.upsert({
      where: { email: emp.email },
      update: emp,
      create: { ...emp, tenantId }
    });
  }

  const melis = await prisma.employee.findUnique({ where: { email: "melis.yilmaz@teknopark.com" } });
  const baris = await prisma.employee.findUnique({ where: { email: "baris.demir@teknopark.com" } });
  const selin = await prisma.employee.findUnique({ where: { email: "selin.aras@teknopark.com" } });

  // 2. Create Performance Goals for Melis
  await prisma.performanceGoal.createMany({
    data: [
      { tenantId, employeeId: melis.id, title: "Yeni Modül Entegrasyonu", description: "Hidden Event modülünün sistemle tam entegrasyonu.", progress: 85, weight: 40, dueDate: new Date("2026-06-30") },
      { tenantId, employeeId: melis.id, title: "Kod Kalitesi %90+", description: "Unit test kapsamının %90 üzerine çıkarılması.", progress: 60, weight: 30, dueDate: new Date("2026-12-31") },
      { tenantId, employeeId: melis.id, title: "Mentorluk", description: "Junior arkadaşlara haftalık mentorluk desteği.", progress: 100, weight: 30, dueDate: new Date("2026-12-31") },
    ]
  });

  // 3. Create an Eval Period
  const period = await prisma.evalPeriod.create({
    data: {
      tenantId,
      name: "2026 Yıl Ortası Değerlendirmesi",
      startDate: new Date("2026-05-01"),
      endDate: new Date("2026-05-31"),
      status: "ACTIVE",
      templateId: "default" // Placeholder
    }
  });

  // 4. Create Evaluation Results (Simulation)
  const results = [
    { evaluateeId: melis.id, finalScore: 4.8, categoryScores: JSON.stringify({ "Teknik": 5, "Liderlik": 4.5, "İletişim": 4.8, "Analitik": 5 }), strengths: JSON.stringify(["Mükemmel kodlama becerisi", "Hızlı problem çözme"]), weaknesses: JSON.stringify(["Zaman yönetimi"]), aiSuggestions: "Liderlik rollerine hazır görünüyor." },
    { evaluateeId: baris.id, finalScore: 4.5, categoryScores: JSON.stringify({ "Teknik": 4.8, "Liderlik": 5, "İletişim": 4.2, "Analitik": 4.5 }), strengths: JSON.stringify(["Güçlü liderlik", "Vizyoner"]), weaknesses: JSON.stringify(["Detaylara odaklanma"]), aiSuggestions: "Stratejik planlama eğitimleri önerilir." },
  ];

  for (const res of results) {
    await prisma.evalResult.upsert({
      where: { evaluateeId_periodId: { evaluateeId: res.evaluateeId, periodId: period.id } },
      update: res,
      create: { ...res, tenantId, periodId: period.id }
    });
  }

  // 5. Create Participants for 360 (Task list simulation)
  await prisma.evalParticipant.createMany({
    data: [
      { tenantId, periodId: period.id, evaluateeId: melis.id, evaluatorId: baris.id, relationship: "MANAGER", status: "PENDING" },
      { tenantId, periodId: period.id, evaluateeId: melis.id, evaluatorId: selin.id, relationship: "PEER", status: "COMPLETED", completedAt: new Date() },
    ]
  });

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
