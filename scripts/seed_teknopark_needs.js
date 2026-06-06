const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const divergenceReasons = [
  "Öncelik farklılığı",
  "Teknik yeterlilik mevcut",
  "Daha kritik ihtiyaç bulunuyor",
  "Pozisyon ihtiyacı farklı",
  "Eğitim seviyesi uygun değil",
  "Operasyonel öncelik farklı",
  "Bütçe önceliği farklı",
  "Departman stratejisi farklı"
];

const sampleReasons = [
  "İş süreçlerimizde veri analizi yetkinliklerimizi artırarak daha hızlı karar almak istiyoruz.",
  "Müşteri sunumlarında daha ikna edici ve profesyonel slaytlar hazırlamam gerekiyor.",
  "Yeni rolümde ekibi daha iyi yönetebilmek ve delege etme becerilerimi geliştirmek için bu eğitime ihtiyacım var.",
  "KVKK uyum süreçlerindeki yasal sorumluluklarımızı net bir şekilde öğrenmek istiyorum.",
  "Ekip arkadaşlarımla departmanlar arası koordinasyonu ve iletişimi güçlendirmek adına faydalı olacaktır.",
  "Günlük zamanı planlama ve işleri önceliklendirme konusunda kendimi geliştirmek istiyorum.",
  "Kodlama standartlarımızı modernleştirmek ve API entegrasyon süreçlerini hızlandırmak amacıyla bu eğitimi talep ediyorum."
];

const managerFreeTexts = [
  "Şu anki bütçe önceliğimiz daha çok teknik eğitimlere ayrılmıştır, bu nedenle liderlik eğitimini bir sonraki çeyreğe erteliyoruz.",
  "Çalışanın bu alanda zaten yeterli teknik birikimi mevcuttur. Bunun yerine daha kritik olan proje yönetimi eğitimine yönlendirilmesi uygun bulunmuştur.",
  "Departmanın bu dönemki stratejik hedefleri doğrultusunda öncelikli eğitim ihtiyacı SQL veritabanı yönetimidir.",
  "Operasyonel iş yoğunluğu sebebiyle bu süresi uzun eğitimi şu an planlayamıyoruz. Daha kısa ve seviyesi uygun olan alternatif belirlenmiştir."
];

async function main() {
  console.log('Seeding TeknoPark training needs samples...');

  // 1. TeknoPark Tenant'ını Bul
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "TeknoPark" } }
  });

  if (!tenant) {
    console.error('TeknoPark Bilişim tenant not found in DB!');
    return;
  }
  console.log(`Found Tenant: ${tenant.name} (${tenant.id})`);

  // 2. Çalışanları Bul
  const employees = await prisma.employee.findMany({
    where: { tenantId: tenant.id }
  });
  console.log(`Found ${employees.length} employees in TeknoPark.`);

  if (employees.length === 0) {
    console.error('No employees found under TeknoPark!');
    return;
  }

  // 3. Eğitim Başlıklarını Bul
  const trainings = await prisma.trainingItem.findMany();
  console.log(`Found ${trainings.length} total training items in DB.`);

  if (trainings.length === 0) {
    console.error('No training items found in DB. Run seed_trainings.js first!');
    return;
  }

  // 4. Eski Dönemleri Temizle (Tekrar çalıştırılabilir olması için)
  await prisma.trainingNeedsPeriod.deleteMany({
    where: { tenantId: tenant.id }
  });
  console.log('Cleared existing training needs periods for TeknoPark.');

  // 5. 5 Dönem Tanımla
  const periodsData = [
    {
      name: "2025 Q1 Eğitim İhtiyaç Analizi",
      status: "ARCHIVED",
      startDate: new Date("2025-01-01"),
      endDate: new Date("2025-01-30"),
      scope: "ALL",
      priorityTypes: JSON.stringify(["Teknik gelişim", "Genel gelişim"]),
      managerDescription: "2025 yılı birinci çeyrek gelişim planlamalarımız için eğitim taleplerinizi giriniz."
    },
    {
      name: "2025 Q2 Eğitim İhtiyaç Analizi",
      status: "COMPLETED",
      startDate: new Date("2025-04-01"),
      endDate: new Date("2025-04-30"),
      scope: "ALL",
      priorityTypes: JSON.stringify(["Teknik gelişim", "Liderlik gelişimi"]),
      managerDescription: "Şirket içi yetkinlik matrislerini güncellemek amacıyla ikinci çeyrek analiz sürecini başlatıyoruz."
    },
    {
      name: "2025 Q3 Eğitim İhtiyaç Analizi",
      status: "CANCELLED",
      startDate: new Date("2025-07-01"),
      endDate: new Date("2025-07-30"),
      scope: "ALL",
      priorityTypes: JSON.stringify(["Uyum eğitimleri", "Dijital dönüşüm"]),
      managerDescription: "Yaz dönemi operasyonel yoğunlukları sebebiyle bu analiz süreci bütçe revizyonları nedeniyle iptal edilmiştir."
    },
    {
      name: "2025 Q4 Eğitim İhtiyaç Analizi",
      status: "COMPLETED",
      startDate: new Date("2025-10-01"),
      endDate: new Date("2025-10-30"),
      scope: "ALL",
      priorityTypes: JSON.stringify(["Liderlik gelişimi", "Genel gelişim", "Uyum eğitimleri"]),
      managerDescription: "Yılın son çeyreği kapsamında kurumsal ve bireysel gelişim taleplerinizi iletiniz."
    },
    {
      name: "2026 Q1 Eğitim İhtiyaç Analizi",
      status: "ACTIVE", // Devam eden süreç
      startDate: new Date("2026-05-01"),
      endDate: new Date("2026-06-30"),
      scope: "ALL",
      priorityTypes: JSON.stringify(["Teknik gelişim", "Liderlik gelişimi", "Uyum eğitimleri", "Dijital dönüşüm"]),
      managerDescription: "2026 yılı eğitim ve gelişim planlamaları için iş verimliliğinizi artıracağını düşündüğünüz talepleri detaylı gerekçelerle giriniz."
    }
  ];

  for (const pData of periodsData) {
    const period = await prisma.trainingNeedsPeriod.create({
      data: {
        tenantId: tenant.id,
        name: pData.name,
        status: pData.status,
        startDate: pData.startDate,
        endDate: pData.endDate,
        scope: pData.scope,
        priorityTypes: pData.priorityTypes,
        managerDescription: pData.managerDescription,
        reminderInterval: 5,
        participationStatus: "EXPECTED"
      }
    });

    console.log(`Created Period: ${period.name} (${period.status})`);

    // Her çalışan için bu dönemde form oluştur
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];

      // Belirli statüler atayalım
      let responseStatus = "COMPLETED"; // Eski dönemler için varsayılan tamamlanmış
      if (period.status === "ACTIVE") {
        // Aktif periyotta statüleri dağıtalım:
        if (i % 3 === 0) responseStatus = "EMPLOYEE_COMPLETED"; // Amir onayı bekliyor
        else if (i % 3 === 1) responseStatus = "DRAFT"; // Personel taslakta bırakmış
        else responseStatus = "COMPLETED"; // Tamamlanmış (Amir de onaylamış)
      } else if (period.status === "CANCELLED") {
        responseStatus = "DRAFT";
      }

      const response = await prisma.trainingNeedsResponse.create({
        data: {
          tenantId: tenant.id,
          periodId: period.id,
          employeeId: emp.id,
          status: responseStatus,
          additionalRequest: i % 2 === 0 ? "SQL İleri Veri Analitiği eğitimi almak istiyorum." : null
        }
      });

      // Her personele rastgele 3 adet eğitim seçelim
      const selectedTrainings = [];
      while (selectedTrainings.length < 3) {
        const randTraining = trainings[Math.floor(Math.random() * trainings.length)];
        if (!selectedTrainings.find(t => t.id === randTraining.id)) {
          selectedTrainings.push(randTraining);
        }
      }

      // Seçimleri kaydet ve amir onaylarını doldur
      for (let j = 0; j < selectedTrainings.length; j++) {
        const tr = selectedTrainings[j];
        
        let isApproved = true;
        let altTrainingId = null;
        let reasonDropdown = null;
        let freeText = null;

        // Bazı seçimleri amir reddetsin / değiştirsin (ayrışma raporu için)
        if (responseStatus === "COMPLETED" && j === 0 && i % 2 === 0) {
          isApproved = false;
          // Kendisinden farklı bir eğitim seçelim alternatif olarak
          let altTr = trainings.find(t => t.id !== tr.id && t.categoryId === tr.categoryId);
          if (!altTr) altTr = trainings.find(t => t.id !== tr.id);
          
          altTrainingId = altTr ? altTr.id : null;
          reasonDropdown = divergenceReasons[Math.floor(Math.random() * divergenceReasons.length)];
          freeText = managerFreeTexts[Math.floor(Math.random() * managerFreeTexts.length)];
        } else if (responseStatus === "EMPLOYEE_COMPLETED") {
          // Onay bekliyor durumundaysa kararlar null'dur
          isApproved = null;
        }

        await prisma.trainingNeedsSelection.create({
          data: {
            responseId: response.id,
            trainingItemId: tr.id,
            reason: sampleReasons[Math.floor(Math.random() * sampleReasons.length)],
            isApprovedByManager: isApproved,
            managerAlternativeTrainingId: altTrainingId,
            managerReasonDropdown: reasonDropdown,
            managerFreeText: freeText
          }
        });
      }
    }
  }

  console.log('TeknoPark Bilişim training needs samples successfully seeded!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
