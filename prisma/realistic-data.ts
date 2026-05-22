import { PrismaClient } from '@prisma/client'

const prisma: any = new PrismaClient()

async function main() {
  console.log('--- Gerçekçi Örnek Veri Seed Başlatılıyor ---');

  // 1. Tenant'ı bul (teknopark veya ilk tenant)
  const tenant = await prisma.tenant.findFirst({ where: { slug: 'teknopark' } });
  if (!tenant) {
    console.error('Tenant bulunamadı! Lütfen önce ana seed scriptini çalıştırın.');
    return;
  }

  console.log(`Tenant: ${tenant.name} (${tenant.id}) için veriler oluşturuluyor...`);

  // Temizlik (Tekrar çalıştırılabilir olması için)
  await prisma.activity.deleteMany({ where: { tenantId: tenant.id } });
  await prisma.evalParticipant.deleteMany({ where: { tenantId: tenant.id } });
  await prisma.evalPeriod.deleteMany({ where: { tenantId: tenant.id } });
  await prisma.evalTemplate.deleteMany({ where: { tenantId: tenant.id } });
  await prisma.evalQuestionTemplate.deleteMany({ where: { tenantId: tenant.id } });
  await prisma.vehicleDetail.deleteMany({ where: { asset: { tenantId: tenant.id } } });
  await prisma.asset.deleteMany({ where: { tenantId: tenant.id, category: 'Araç' } });

  // 2. Performans Ayarları
  await prisma.evaluationSettings.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      weightSelf: 10,
      weightManager: 30,
      weightSubordinate: 20,
      weightPeer: 20,
      weightColleague: 10,
      weightExternal: 10
    }
  });

  // 3. Gerçekçi Soru Şablonları
  const questions = [
    { category: 'Liderlik', question: 'Ekibine vizyon ve yön verme konusunda ne kadar başarılı?', description: 'Stratejik hedeflere ulaşmak için ekibi motive etme yeteneği.' },
    { category: 'Liderlik', question: 'Karar alma süreçlerinde sorumluluk alıyor mu?', description: 'Kritik anlarda inisiyatif kullanma ve sonuçlarını üstlenme.' },
    { category: 'İletişim', question: 'Fikirlerini açık ve anlaşılır bir şekilde ifade edebiliyor mu?', description: 'Sözlü ve yazılı iletişimde netlik.' },
    { category: 'İletişim', question: 'Geri bildirimlere açık ve yapıcı yaklaşıyor mu?', description: 'Eleştirileri gelişime dönüştürme kapasitesi.' },
    { category: 'İş Birliği', question: 'Ekip içindeki uyumu ve yardımlaşmayı destekliyor mu?', description: 'Bireysel hedefler yerine ekip başarısına odaklanma.' },
    { category: 'Teknik Yetkinlik', question: 'Kendi alanındaki güncel gelişmeleri takip ediyor mu?', description: 'Teknik bilgi birikimi ve öğrenme isteği.' },
    { category: 'Problem Çözme', question: 'Beklenmedik sorunlar karşısında çözüm üretebiliyor mu?', description: 'Analitik düşünme ve alternatif yol haritaları.' }
  ];

  const questionIds = [];
  for (const q of questions) {
    const created = await prisma.evalQuestionTemplate.create({
      data: { ...q, tenantId: tenant.id }
    });
    questionIds.push(created.id);
  }

  // 4. Performans Şablonu
  const template = await prisma.evalTemplate.create({
    data: {
      tenantId: tenant.id,
      name: '2024 Yıllık Yetkinlik Değerlendirmesi',
      description: 'Tüm departmanlar için geçerli standart 360 derece değerlendirme formu.',
      questions: JSON.stringify(questionIds)
    }
  });

  // 5. Aktif Dönem
  const period = await prisma.evalPeriod.create({
    data: {
      tenantId: tenant.id,
      templateId: template.id,
      name: '2024 Yıl Sonu Performans Dönemi',
      startDate: new Date(2024, 11, 1),
      endDate: new Date(2025, 0, 15),
      status: 'ACTIVE'
    }
  });

  // 6. Örnek Araçlar (Filo)
  const vehicles = [
    { plate: '34 AAA 123', name: 'Volkswagen Passat', debt: 0, delay: 0, risk: 'LOW' },
    { plate: '06 BBB 456', name: 'Ford Focus', debt: 15000, delay: 2500, risk: 'MEDIUM' },
    { plate: '35 CCC 789', name: 'Renault Megane', debt: 45000, delay: 12000, risk: 'CRITICAL' },
    { plate: '34 DDD 012', name: 'Fiat Egea', debt: 0, delay: 0, risk: 'LOW' }
  ];

  for (const v of vehicles) {
    const asset = await prisma.asset.create({
      data: {
        tenantId: tenant.id,
        name: v.name,
        category: 'Araç',
        serialNumber: `VIN-${Math.random().toString(36).substring(7).toUpperCase()}`,
        status: v.risk === 'CRITICAL' ? 'REPAIR' : 'ASSIGNED'
      }
    });

    await prisma.vehicleDetail.create({
      data: {
        assetId: asset.id,
        plate: v.plate,
        riskLevel: v.risk,
        delayedAmount: v.delay,
        totalDebt: v.debt,
        insuranceEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        inspectionEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      }
    });
  }

  // 7. Performans Katılımcıları (Dashboard'da veri görünmesi için)
  console.log('Performans katılımcıları oluşturuluyor...');
  const allEmployees = await prisma.employee.findMany({ where: { tenantId: tenant.id } });
  
  // İlk 5 kişiyi değerlendirilen yapalım
  for (let i = 0; i < 5; i++) {
    const evaluatee = allEmployees[i];
    if (!evaluatee) continue;

    // Kendisi (Self)
    await prisma.evalParticipant.create({
      data: {
        tenantId: tenant.id,
        periodId: period.id,
        evaluateeId: evaluatee.id,
        evaluatorId: evaluatee.id,
        relationship: 'SELF',
        status: i < 2 ? 'COMPLETED' : 'PENDING',
        completedAt: i < 2 ? new Date() : null
      }
    });

    // Yöneticisi (Manager - İlk kişi herkese yönetici olsun demo için)
    if (evaluatee.id !== allEmployees[0].id) {
      await prisma.evalParticipant.create({
        data: {
          tenantId: tenant.id,
          periodId: period.id,
          evaluateeId: evaluatee.id,
          evaluatorId: allEmployees[0].id,
          relationship: 'MANAGER',
          status: 'PENDING'
        }
      });
    }
  }

  // 8. Dashboard Aktiviteleri
  const activities = [
    { type: 'LOGIN', content: 'Sisteme giriş yaptı.', userId: null },
    { type: 'ASSET_ASSIGNED', content: 'Yeni araç zimmetlendi: 34 AAA 123', userId: null },
    { type: 'PERFORMANCE_INITIATED', content: '2024 Yıl Sonu dönemi başlatıldı.', userId: null },
    { type: 'EXPENSE_APPROVED', content: 'Yol masrafı onaylandı: 450.00 TL', userId: null },
    { type: 'EMPLOYEE_CREATED', content: 'Yeni personel kaydı oluşturuldu: Elif Demir', userId: null }
  ];

  for (const act of activities) {
    const randomEmp = allEmployees[Math.floor(Math.random() * allEmployees.length)];
    const user = await prisma.user.findFirst({ where: { email: randomEmp.email } });
    await prisma.activity.create({
      data: {
        tenantId: tenant.id,
        userId: user?.id || null,
        type: act.type,
        content: act.content,
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 5) * 60 * 60 * 1000)
      }
    });
  }

  console.log('--- Gerçekçi Örnek Veri Seed Başarıyla Tamamlandı ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
