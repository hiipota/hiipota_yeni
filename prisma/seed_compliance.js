
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // 1. Find or create a tenant
  let tenant = await prisma.tenant.findFirst({ where: { slug: 'teknopark' } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Teknopark İstanbul',
        slug: 'teknopark',
        activeModules: '["compliance", "employees", "settings"]',
      }
    });
  }

  // 2. Add realistic personnel
  const personnelData = [
    { email: 'melis.yilmaz@teknopark.com', firstName: 'Melis', lastName: 'Yılmaz', title: 'İK Direktörü', department: 'İnsan Kaynakları' },
    { email: 'ahmet.demir@teknopark.com', firstName: 'Ahmet', lastName: 'Demir', title: 'Hukuk Müşaviri', department: 'Hukuk' },
    { email: 'canan.kaya@teknopark.com', firstName: 'Canan', lastName: 'Kaya', title: 'İSG Uzmanı', department: 'İş Sağlığı ve Güvenliği' },
    { email: 'burak.oz@teknopark.com', firstName: 'Burak', lastName: 'Öz', title: 'Yazılım Geliştirici', department: 'Teknoloji' },
    { email: 'selin.ak@teknopark.com', firstName: 'Selin', lastName: 'Ak', title: 'Pazarlama Uzmanı', department: 'Pazarlama' },
  ];

  const employees = [];
  for (const p of personnelData) {
    let emp = await prisma.employee.findUnique({ where: { email: p.email } });
    if (!emp) {
      emp = await prisma.employee.create({
        data: {
          ...p,
          tenantId: tenant.id,
          employmentStatus: 'ACTIVE',
          hireDate: new Date('2023-01-15'),
        }
      });
    }
    employees.push(emp);
  }

  // 3. Create Compliance Settings
  await prisma.complianceSettings.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      dataRetentionYears: 10,
      autoDestructionEnabled: true,
      aiComplianceCheck: true,
    }
  });

  // 4. Create Default Email Templates (Corporate Language)
  const templates = [
    {
      type: 'KVKK_REMINDER',
      subject: 'Önemli: KVKK Aydınlatma ve Rıza Metni Onayı Hakkında',
      body: `Sayın {{firstName}} {{lastName}},\n\nŞirketimizin veri güvenliği politikaları ve 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca, güncellenmiş aydınlatma ve rıza metinlerini dijital olarak onaylamanız gerekmektedir.\n\nLütfen en kısa sürede sisteme giriş yaparak "Hukuki Uyum" sekmesi altından ilgili belgeleri inceleyip onaylayınız.\n\nSaygılarımızla,\n{{companyName}} Hukuk ve Uyum Departmanı`
    },
    {
      type: 'POLICY_PUBLISHED',
      subject: 'Yeni Şirket Politikası Yayını: {{policyTitle}}',
      body: `Değerli Çalışanımız,\n\nŞirketimizin {{category}} kategorisindeki "{{policyTitle}}" politikası güncellenmiş ve yürürlüğe girmiştir. Yeni politikayı ekte bulabilir veya dijital panelimiz üzerinden "Politika Paylaşım Merkezi" sekmesinden ulaşabilirsiniz.\n\nBilgilerinize sunar, iyi çalışmalar dileriz.\n\n{{companyName}} Yönetim`
    },
    {
      type: 'DISCIPLINARY_NOTICE',
      subject: 'Savunma Talebi Bildirimi',
      body: `Sayın {{firstName}} {{lastName}},\n\n{{incidentDate}} tarihinde gerçekleştiği iddia edilen {{incidentType}} konusu ile ilgili olarak savunmanızın talep edilmesine karar verilmiştir. Savunmanızı 3 (üç) iş günü içerisinde sistem üzerinden "Disiplin Süreçleri" bölümünden iletmenizi rica ederiz.\n\nBilgilerinize,\n{{companyName}} Disiplin Kurulu`
    },
    {
      type: 'CERTIFICATE_EXPIRY',
      subject: 'Hatırlatma: İSG Sertifikası Geçerlilik Süresi Sonu',
      body: `Sayın {{firstName}} {{lastName}},\n\nSistemimizde kayıtlı olan "{{certificateName}}" belgenizin geçerlilik süresi {{expiryDate}} tarihinde sona erecektir. Yasal uyumluluk gereği belgenizin yenilenmesi ve güncel kopyasının sisteme yüklenmesi önem arz etmektedir.\n\nSaygılarımızla,\n{{companyName}} İSG Birimi`
    }
  ];

  for (const t of templates) {
    await prisma.complianceMailTemplates.upsert({
      where: { tenantId_type: { tenantId: tenant.id, type: t.type } },
      update: { subject: t.subject, body: t.body },
      create: { ...t, tenantId: tenant.id }
    });
  }

  // 5. Create Documents and Consents
  const doc = await prisma.consentDocument.create({
    data: {
      tenantId: tenant.id,
      title: 'KVKK Aydınlatma ve Açık Rıza Metni',
      content: 'Bu metin, kişisel verilerinizin işlenmesi hakkında sizi bilgilendirmek amacıyla hazırlanmıştır. Şirketimiz verilerinizi 6698 sayılı kanun uyarınca korumaktadır...',
      version: '2.0',
      isRequired: true,
    }
  });

  // Add history
  await prisma.consentDocumentHistory.create({
    data: {
      consentDocumentId: doc.id,
      version: '1.0',
      content: 'Eski KVKK metni içeriği buradaydı. Sürüm 1.0 geçersizdir.',
    }
  });

  // 6. Add Policies
  await prisma.companyPolicy.createMany({
    data: [
      { tenantId: tenant.id, title: 'Bilgi Güvenliği Politikası', category: 'SECURITY', content: 'Şirket içi bilgi güvenliği kuralları...', version: '1.2' },
      { tenantId: tenant.id, title: 'Uzaktan Çalışma Yönetmeliği', category: 'HR', content: 'Evden çalışma ve ekipman kullanımı kuralları...', version: '2.1' },
      { tenantId: tenant.id, title: 'Etik Kurallar Kitapçığı', category: 'GENERAL', content: 'Şirket içi davranış ve etik standartları...', version: '1.0' },
    ]
  });

  // 7. Add NDAs
  await prisma.ndaDocument.create({
    data: {
      tenantId: tenant.id,
      partyName: 'Global Cloud Services Ltd.',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2027-01-01'),
      status: 'ACTIVE'
    }
  });

  // 8. Add Audit Reports
  await prisma.auditReport.create({
    data: {
      tenantId: tenant.id,
      title: '2024 Q1 KVKK Uyumluluk Denetimi',
      auditDate: new Date('2024-03-15'),
      auditor: 'KPMG Türkiye',
      summary: 'Genel uyum düzeyi %94 olarak tespit edilmiştir. İyileştirme önerileri raporlanmıştır.'
    }
  });

  // 9. Add Access Matrix
  await prisma.accessMatrix.createMany({
    data: [
      { tenantId: tenant.id, employeeId: employees[0].id, resourceName: 'Maaş Bordroları', accessLevel: 'ADMIN', grantedBy: 'Sistem' },
      { tenantId: tenant.id, employeeId: employees[1].id, resourceName: 'Hukuk Klasörü', accessLevel: 'ADMIN', grantedBy: 'Sistem' },
      { tenantId: tenant.id, employeeId: employees[3].id, resourceName: 'Sunucu Logları', accessLevel: 'READ', grantedBy: 'Bilgi İşlem' },
    ]
  });

  // 10. Add some OHS Certificates
  await prisma.oshCertificate.create({
    data: {
      tenantId: tenant.id,
      employeeId: employees[0].id, // Melis
      name: 'Temel İş Sağlığı ve Güvenliği Eğitimi',
      issueDate: new Date('2023-05-20'),
      expiryDate: new Date('2026-05-20'),
      status: 'ACTIVE'
    }
  });

  // 11. Add a Disciplinary Action example
  await prisma.disciplinaryAction.create({
    data: {
      tenantId: tenant.id,
      employeeId: employees[3].id, // Burak
      incidentDate: new Date(),
      incidentType: 'Mesai Saati İhlali',
      description: 'Haftalık çalışma saati limitlerine uyulmadığı tespit edilmiştir.',
      status: 'OPEN',
      defenseRequested: true
    }
  });

  // 12. Add Audit Log with "Time Stamped" logic
  await prisma.complianceAuditLog.create({
    data: {
      tenantId: tenant.id,
      action: 'KVKK_DOC_CREATED',
      details: `KVKK metni oluşturuldu. Versiyon: 2.0`,
      performedBy: 'Sistem Yöneticisi',
      ipAddress: '192.168.1.1',
    }
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
