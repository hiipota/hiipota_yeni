const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany({ where: { name: { contains: 'Teknopark' } } });
  if (tenants.length === 0) {
    console.log("Teknopark tenant not found. Please seed tenants first.");
    return;
  }

  const tenant = tenants[0];
  console.log(`Using tenant: ${tenant.name} (${tenant.id})`);

  // 1. Ensure Global Templates
  const templates = [
    { id: 'nufus-cuzdani', name: "Nüfus Cüzdanı Fotokopisi", description: "Önlü arkalı renkli tarama", category: "ALL" },
    { id: 'adli-sicil', name: "Adli Sicil Kaydı", description: "E-devlet üzerinden son 1 ay içinde alınmış", category: "ALL" },
    { id: 'diploma', name: "Diploma Fotokopisi", description: "Noter onaylı veya e-devlet barkodlu", category: "ALL" },
    { id: 'saha-guvenlik', name: "Saha Güvenlik Sertifikası", description: "Sadece saha personeli için geçerlidir", category: "FIELD" },
    { id: 'ikametgah', name: "İkametgah Belgesi", description: "E-devlet üzerinden alınmış", category: "ALL" }
  ];

  for (const t of templates) {
    await prisma.onboardingDocumentTemplate.upsert({
      where: { id: t.id },
      update: t,
      create: t
    });
  }

  const allTemplates = await prisma.onboardingDocumentTemplate.findMany();

  // 2. Melis Yılmaz and others
  const employeesData = [
    { firstName: "Melis", lastName: "Yılmaz", email: "melis.yilmaz@teknopark.com", department: "İK ve Operasyon", title: "Kıdemli İK Yöneticisi" },
    { firstName: "Mert", lastName: "Yılmaz", email: "mert.yilmaz@example.com", department: "Yazılım", title: "Senior Developer" },
    { firstName: "Ayşe", lastName: "Demir", email: "ayse.demir@example.com", department: "İnsan Kaynakları", title: "HR Specialist" }
  ];

  for (const emp of employeesData) {
    const createdEmp = await prisma.employee.upsert({
      where: { email: emp.email },
      update: emp,
      create: { ...emp, tenantId: tenant.id }
    });

    // Clean old files for a clean seed
    await prisma.employeeOnboardingFile.deleteMany({ where: { employeeId: createdEmp.id } });
    await prisma.onboardingTask.deleteMany({ where: { employeeId: createdEmp.id } });

    if (emp.firstName === "Melis") {
      // Melis has most docs approved, one pending
      for (const tpl of allTemplates.slice(0, 3)) {
        await prisma.employeeOnboardingFile.create({
          data: {
            employeeId: createdEmp.id,
            templateId: tpl.id,
            status: "APPROVED",
            ocrData: JSON.stringify({ match: true, tc: "345****123", birthDate: "1988-06-12" }),
            receivedAt: new Date()
          }
        });
      }
      await prisma.employeeOnboardingFile.create({
        data: {
          employeeId: createdEmp.id,
          templateId: allTemplates[3].id,
          status: "SUBMITTED",
          receivedAt: new Date()
        }
      });
    } else if (emp.firstName === "Mert") {
      for (const tpl of allTemplates.filter(t => t.category === "ALL")) {
        await prisma.employeeOnboardingFile.create({
          data: {
            employeeId: createdEmp.id,
            templateId: tpl.id,
            status: "APPROVED",
            receivedAt: new Date()
          }
        });
      }
    }

    // Add Checklist Items
    await prisma.onboardingTask.createMany({
      data: [
        { tenantId: tenant.id, employeeId: createdEmp.id, title: "Kurumsal Oryantasyon", isCompleted: emp.firstName !== "Ayşe", category: "EĞİTİM" },
        { tenantId: tenant.id, employeeId: createdEmp.id, title: "Ekipman Teslimi (Laptop & Kart)", isCompleted: emp.firstName === "Melis", category: "BT" },
        { tenantId: tenant.id, employeeId: createdEmp.id, title: "Gizlilik Sözleşmesi İmzalatılması", isCompleted: true, category: "HUKUK" }
      ]
    });
  }

  console.log("Melis Yılmaz (Teknopark) and other realistic data seeded.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
