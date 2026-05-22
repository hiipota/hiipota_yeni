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

  // 1. Module Settings (Weights & Privacy)
  console.log("Seeding settings...");
  await prisma.evaluationSettings.upsert({
    where: { tenantId },
    update: {
      weightSelf: 15,
      weightManager: 40,
      weightSubordinate: 15,
      weightPeer: 20,
      weightColleague: 10,
      isAnonymous: true,
      allowEmployeeEvaluateManager: true
    },
    create: {
      tenantId,
      weightSelf: 15,
      weightManager: 40,
      weightSubordinate: 15,
      weightPeer: 20,
      weightColleague: 10,
      isAnonymous: true,
      allowEmployeeEvaluateManager: true
    }
  });

  // 2. Corporate Email Templates
  console.log("Seeding email templates...");
  const templates = [
    {
      type: "INVITATION",
      channel: "EMAIL",
      subject: "2026 Yıl Ortası 360° Değerlendirme Süreci Başladı",
      body: "Sayın {firstName} {lastName},\n\nŞirketimizin sürekli gelişim kültürü kapsamında 2026 Yıl Ortası 360° Değerlendirme süreci başlamıştır.\n\nSizin için atanan değerlendirme görevlerini tamamlamanız, ekip arkadaşlarımızın gelişimi için kritik önem taşımaktadır.\n\nSüreç Sonu: {endDate}\n\nİyi çalışmalar dileriz."
    },
    {
      type: "REMINDER",
      channel: "EMAIL",
      subject: "Hatırlatma: Tamamlanmamış Değerlendirme Görevleriniz Hakkında",
      body: "Sayın {firstName} {lastName},\n\n360° değerlendirme sürecinin tamamlanmasına {days} gün kalmıştır. Henüz tamamlamadığınız değerlendirmeler bulunmaktadır.\n\nLütfen en kısa sürede panel üzerinden giriş yaparak sürecinizi tamamlayınız.\n\nSaygılarımızla."
    },
    {
      type: "COMPLETION",
      channel: "EMAIL",
      subject: "Değerlendirme Sürecini Tamamladığınız İçin Teşekkürler",
      body: "Sayın {firstName} {lastName},\n\n360° değerlendirme sürecine sağladığınız değerli katkılar için teşekkür ederiz. Geri bildirimleriniz gelişim yolculuğumuzda büyük önem taşımaktadır.\n\nİyi çalışmalar."
    }
  ];

  for (const t of templates) {
    const existing = await prisma.evalNotificationTemplate.findFirst({
      where: { tenantId, type: t.type, channel: t.channel }
    });
    if (existing) {
      await prisma.evalNotificationTemplate.update({ where: { id: existing.id }, data: t });
    } else {
      await prisma.evalNotificationTemplate.create({ data: { ...t, tenantId } });
    }
  }

  // 3. Realistic Employees
  console.log("Seeding employees...");
  const employeesData = [
    { firstName: "Melis", lastName: "Yılmaz", email: "melis.yilmaz@teknopark.com", department: "Yazılım", title: "Kıdemli Geliştirici", systemCode: 9001, photoUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150&auto=format&fit=crop" },
    { firstName: "Barış", lastName: "Demir", email: "baris.demir@teknopark.com", department: "Yazılım", title: "Takım Lideri", systemCode: 9002, photoUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=150&auto=format&fit=crop" },
    { firstName: "Can", lastName: "Öztürk", email: "can.ozturk@teknopark.com", department: "Yazılım", title: "Backend Geliştirici", systemCode: 9003, photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=150&auto=format&fit=crop" },
    { firstName: "Selin", lastName: "Aras", email: "selin.aras@teknopark.com", department: "İK", title: "İK Müdürü", systemCode: 9004, photoUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=150&auto=format&fit=crop" },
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
  
  // 4. Eval Period
  console.log("Seeding periods...");
  const oldPeriod = await prisma.evalPeriod.upsert({
    where: { id: "old-period" },
    update: {},
    create: {
      id: "old-period",
      tenantId,
      name: "2025 Yıl Sonu Değerlendirmesi",
      startDate: new Date("2025-11-01"),
      endDate: new Date("2025-12-15"),
      status: "COMPLETED",
      templateId: "default"
    }
  });

  const period = await prisma.evalPeriod.create({
    data: {
      tenantId,
      name: "2026 Yıl Ortası Değerlendirmesi",
      startDate: new Date("2026-05-01"),
      endDate: new Date("2026-06-15"),
      status: "ACTIVE",
      templateId: "default"
    }
  });

  // 5. Eval Results (9-Box Grid data + Trends)
  console.log("Seeding results...");
  const results = [
    { 
      evaluateeId: melis.id, 
      periodId: oldPeriod.id,
      finalScore: 4.2, 
      potentialScore: 4.5,
      tenantId
    },
    { 
      evaluateeId: melis.id, 
      periodId: period.id,
      finalScore: 4.8, 
      potentialScore: 4.9, // Star
      categoryScores: JSON.stringify({ "Teknik": 5, "Liderlik": 4.5, "İletişim": 4.8, "Analitik": 5 }), 
      strengths: JSON.stringify(["Mükemmel kodlama becerisi", "Hızlı problem çözme", "Takım çalışmasına yatkınlık"]), 
      weaknesses: JSON.stringify(["Zaman yönetimi", "Delegasyon"]), 
      aiSuggestions: "Melis Hanım, teknik yetkinlikleri en üst seviyede olan bir çalışanımızdır. Gelecekte Takım Liderliği veya Yazılım Mimarlığı rolleri için en güçlü adaydır. Liderlik eğitimleriyle desteklenmelidir." 
    },
    { 
      evaluateeId: baris.id, 
      periodId: period.id,
      finalScore: 4.2, 
      potentialScore: 4.5, // High Potential
      categoryScores: JSON.stringify({ "Teknik": 4, "Liderlik": 4.8, "İletişim": 4.5, "Analitik": 4 }), 
      strengths: JSON.stringify(["Güçlü liderlik", "Vizyoner bakış açısı"]), 
      weaknesses: JSON.stringify(["Detaylara odaklanma"]), 
      aiSuggestions: "Barış Bey, ekibini yönetme konusunda çok başarılıdır. Stratejik planlama becerilerini geliştirmesi durumunda üst yönetim rolleri için değerlendirilebilir." 
    }
  ];

  for (const res of results) {
    await prisma.evalResult.upsert({
      where: { evaluateeId_periodId: { evaluateeId: res.evaluateeId, periodId: res.periodId } },
      update: res,
      create: { ...res, tenantId }
    });
  }

  // 6. Succession Plans
  console.log("Seeding succession plans...");
  await prisma.successionPlan.upsert({
    where: { id: "melis-succession" },
    update: {},
    create: {
      id: "melis-succession",
      tenantId,
      employeeId: melis.id,
      roleName: "Yazılım Mimarı (Software Architect)",
      readiness: "READY_NOW",
      notes: "Melis, teknik liderlik konusunda kendini ispatladı. Mimari süreçlerde aktif rol alabilir."
    }
  });

  await prisma.successionPlan.upsert({
    where: { id: "baris-succession" },
    update: {},
    create: {
      id: "baris-succession",
      tenantId,
      employeeId: baris.id,
      roleName: "Mühendislik Direktörü",
      readiness: "READY_1_2_YEARS",
      notes: "Barış'ın stratejik yönetim ve bütçe yönetimi konularında gelişmesi gerekiyor."
    }
  });

  // 7. External Reviewer
  console.log("Seeding external reviewer...");
  const externalReviewer = await prisma.externalReviewer.upsert({
    where: { token: "test-token-123" },
    update: {},
    create: {
      tenantId,
      email: "client@example.com",
      firstName: "Ahmet",
      lastName: "Müşteri",
      companyName: "Global Solutions Inc.",
      token: "test-token-123",
      expiresAt: new Date("2026-12-31"),
      reason: "Müşteri Geri Bildirimi"
    }
  });

  await prisma.evalParticipant.upsert({
    where: { id: "external-p-1" },
    update: {},
    create: {
      id: "external-p-1",
      tenantId,
      periodId: period.id,
      evaluateeId: melis.id,
      externalId: externalReviewer.id,
      relationship: "EXTERNAL",
      status: "PENDING"
    }
  });

  console.log("Full Performance Seeding (including Succession & External) completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
