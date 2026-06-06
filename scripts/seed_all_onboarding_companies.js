const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Onboarding seed iþlemi baþlatýlýyor...");

  // 1. Þablonlar
  const templates = [
    { id: 'nufus-cuzdani', name: "Nüfus Cüzdaný Fotokopisi", description: "Önlü arkalý renkli tarama", category: "KÝMLÝK" },
    { id: 'adli-sicil', name: "Adli Sicil Kaydý", description: "E-devlet üzerinden son 1 ay içinde alýnmýþ", category: "RESMÝ" },
    { id: 'diploma', name: "Diploma Fotokopisi", description: "Son mezun olunan okul diplomasý", category: "EÐÝTÝM" },
    { id: 'ikametgah', name: "Ýkametgah Belgesi", description: "E-devlet üzerinden alýnmýþ karekodlu", category: "RESMÝ" },
    { id: 'saglik-raporu', name: "Ýþe Giriþ Saðlýk Raporu", description: "Ortak Saðlýk Güvenlik Birimi (OSGB) onaylý", category: "SAÐLIK" },
    { id: 'sgk-bildirge', name: "SGK Ýþe Giriþ Bildirgesi", description: "E-devlet veya muhasebe onaylý", category: "RESMÝ" },
    { id: 'zimmet-formu', name: "Ekipman Zimmet Formu", description: "Teslim edilen bilgisayar ve donanýmlar için", category: "DÝÐER" }
  ];

  for (const t of templates) {
    await prisma.onboardingDocumentTemplate.upsert({
      where: { id: t.id },
      update: t,
      create: t
    });
  }
  const allTemplates = await prisma.onboardingDocumentTemplate.findMany();
  console.log(`${allTemplates.length} adet global þablon hazýr.`);

  // Tüm Þirketleri (Tenants) Çekelim
  const tenants = await prisma.tenant.findMany();
  console.log(`Veritabanýnda ${tenants.length} adet þirket bulundu.`);

  const names = [
    { first: "Can", last: "Yýlmaz" }, { first: "Elif", last: "Kaya" },
    { first: "Murat", last: "Demir" }, { first: "Ceren", last: "Þahin" },
    { first: "Ahmet", last: "Çelik" }, { first: "Selin", last: "Yýldýz" },
    { first: "Burak", last: "Arslan" }, { first: "Merve", last: "Öztürk" },
    { first: "Gökhan", last: "Koç" }, { first: "Büþra", last: "Aydýn" },
    { first: "Deniz", last: "Polat" }, { first: "Zeynep", last: "Özdemir" }
  ];

  const depts = ["Yazýlým", "Ýnsan Kaynaklarý", "Satýþ", "Pazarlama", "Finans", "Operasyon"];
  const titles = {
    "Yazýlým": ["Software Developer", "Frontend Developer", "Backend Developer", "QA Engineer"],
    "Ýnsan Kaynaklarý": ["HR Specialist", "Recruiter", "HR Assistant"],
    "Satýþ": ["Sales Manager", "Account Executive", "Sales Representative"],
    "Pazarlama": ["Marketing Specialist", "SEO Analyst", "Content Writer"],
    "Finans": ["Financial Analyst", "Accountant"],
    "Operasyon": ["Operations Specialist", "Support Agent"]
  };

  for (const tenant of tenants) {
    console.log(`Þirket için iþlem yapýlýyor: ${tenant.name} (${tenant.id})`);

    // Tenant ayarlarýnda bu þablonlarý MANDATORY yapalým
    for (const tpl of allTemplates) {
      await prisma.onboardingDocumentSetting.upsert({
        where: {
          tenantId_templateId: {
            tenantId: tenant.id,
            templateId: tpl.id
          }
        },
        update: { status: "MANDATORY" },
        create: {
          tenantId: tenant.id,
          templateId: tpl.id,
          status: "MANDATORY"
        }
      });
    }

    // Her þirkette 10 çalýþan oluþturalým
    for (let i = 0; i < 10; i++) {
      const namePair = names[i % names.length];
      const suffix = tenant.slug.substring(0, 5);
      const email = `${namePair.first.toLowerCase()}.${namePair.last.toLowerCase()}.${i}@${suffix}.com`;
      const dept = depts[i % depts.length];
      const deptTitles = titles[dept];
      const title = deptTitles[i % deptTitles.length];

      const emp = await prisma.employee.upsert({
        where: { email },
        update: {
          firstName: namePair.first,
          lastName: namePair.last,
          department: dept,
          title: title,
        },
        create: {
          tenantId: tenant.id,
          firstName: namePair.first,
          lastName: namePair.last,
          email,
          department: dept,
          title: title,
          employmentStatus: "ACTIVE",
          hireDate: new Date(Date.now() - (i * 2 + 1) * 24 * 60 * 60 * 1000)
        }
      });

      // Eski evraklarý ve görevleri temizle
      await prisma.employeeOnboardingFile.deleteMany({ where: { employeeId: emp.id } });
      await prisma.onboardingTask.deleteMany({ where: { employeeId: emp.id } });

      // %10 oranýnda eksik evraklý personel (yani i === 0 ise eksik evraklý olsun, 10 kiþiden 1'i = %10)
      const isMissingDocs = (i === 0);

      for (let j = 0; j < allTemplates.length; j++) {
        const tpl = allTemplates[j];

        if (isMissingDocs) {
          // Eksik evraklý ise:
          // ilk 3 evraðý onaylý, 4.sü beklemede, sonrakileri hiç yüklememiþ olsun (PENDING veya dosya kaydý yok)
          if (j < 3) {
            await prisma.employeeOnboardingFile.create({
              data: {
                employeeId: emp.id,
                templateId: tpl.id,
                status: "APPROVED",
                receivedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
              }
            });
          } else if (j === 3) {
            await prisma.employeeOnboardingFile.create({
              data: {
                employeeId: emp.id,
                templateId: tpl.id,
                status: "SUBMITTED",
                receivedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
              }
            });
          } else {
            await prisma.employeeOnboardingFile.create({
              data: {
                employeeId: emp.id,
                templateId: tpl.id,
                status: "PENDING"
              }
            });
          }
        } else {
          // Eksik olmayan normal personeller
          await prisma.employeeOnboardingFile.create({
            data: {
              employeeId: emp.id,
              templateId: tpl.id,
              status: "APPROVED",
              receivedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
            }
          });
        }
      }

      // Görevler ekleyelim
      await prisma.onboardingTask.createMany({
        data: [
          { tenantId: tenant.id, employeeId: emp.id, title: "Kurumsal Oryantasyon Eðitimi", isCompleted: !isMissingDocs, category: "EÐÝTÝM" },
          { tenantId: tenant.id, employeeId: emp.id, title: "Bilgi Güvenliði Farkýndalýk Testi", isCompleted: !isMissingDocs, category: "GÜVENLÝK" },
          { tenantId: tenant.id, employeeId: emp.id, title: "Ekipman Teslimatý (Laptop & Telefon)", isCompleted: true, category: "BT" },
          { tenantId: tenant.id, employeeId: emp.id, title: "E-Posta & Slack Eriþimi Kurulumu", isCompleted: true, category: "BT" }
        ]
      });
    }
  }

  console.log("Tüm þirketlerde örnek veriler baþarýyla tanýmlandý!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
