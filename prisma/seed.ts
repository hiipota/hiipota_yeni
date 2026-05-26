import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma: any = new PrismaClient()

const firstNames = [
  "Ahmet", "Mehmet", "Ayşe", "Fatma", "Can", "Ece", "Burak", "Selin", "Murat", "Zeynep", 
  "Emre", "Derya", "Oğuz", "Aslı", "Deniz", "Gökhan", "Merve", "Tolga", "İrem", "Yusuf",
  "Ali", "Veli", "Hüseyin", "Buse", "Ceren", "Doruk", "Eren", "Fatih", "Gizem", "Hakan",
  "İlkay", "Jale", "Kaan", "Leyla", "Mert", "Nilay", "Onur", "Öykü", "Pelin", "Rıza",
  "Sarp", "Tülay", "Umut", "Ümit", "Volkan", "Yağmur", "Zeki", "Arda", "Bahar", "Cem",
  "Dilek", "Enes", "Filiz", "Gamze", "Hande", "Işık", "Kadir", "Lale", "Metin", "Nalan",
  "Oktay", "Özgür", "Pınar", "Sait", "Şule", "Taner", "Ufuk", "Vildan", "Yaman", "Zehra"
];
const lastNames = [
  "Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Öztürk", "Arslan", "Doğan", "Kılıç", "Aslan", 
  "Aydın", "Yıldız", "Özkan", "Polat", "Özdemir", "Çetin", "Köse", "Erdoğan", "Yavuz", "Kurt",
  "Aras", "Bulut", "Can", "Dağ", "Eren", "Fırat", "Güneş", "Hazar", "Işık", "Kaplan",
  "Koç", "Mutlu", "Narin", "Orhan", "Özer", "Peker", "Sancak", "Taş", "Uçar", "Ünal",
  "Vural", "Yalçın", "Zengin", "Aksoy", "Bayrak", "Candan", "Duman", "Erdem", "Gürsoy", "İnan"
];
const companiesList = [
  { name: "TeknoPark Bilişim", slug: "teknopark", logoUrl: "/logos/logo1.png" },
  { name: "Global Lojistik A.Ş.", slug: "global-lojistik", logoUrl: "/logos/logo2.png" },
  { name: "NetÇözüm Yazılım", slug: "netcozum", logoUrl: "/logos/logo3.png" },
  { name: "Vadi İnşaat Grubu", slug: "vadi-insaat", logoUrl: "/logos/logo1.png" },
  { name: "Mavi Marmara Gıda", slug: "mavi-marmara", logoUrl: "/logos/logo2.png" },
  { name: "Anadolu Enerji", slug: "anadolu-enerji", logoUrl: "/logos/logo3.png" },
  { name: "Zirve Otomotiv", slug: "zirve-oto", logoUrl: "/logos/logo1.png" },
  { name: "Pınar Tekstil", slug: "pinar-tekstil", logoUrl: "/logos/logo2.png" },
  { name: "Ege Turizm", slug: "ege-turizm", logoUrl: "/logos/logo3.png" },
  { name: "Güneş Medya", slug: "gunes-medya", logoUrl: "/logos/logo1.png" },
  { name: "Siber Güvenlik Ltd.", slug: "siber-guv", logoUrl: "/logos/logo2.png" },
  { name: "Hedef İK Danışmanlık", slug: "hedef-ik", logoUrl: "/logos/logo3.png" }
];

const categories = ["Laptop", "Telefon", "Tablet", "Monitör", "Aksesuar"];
const departments = ["Yazılım", "Satış", "Pazarlama", "İK", "Finans", "Operasyon"];
const genders = ["MALE", "FEMALE"];
const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"];
const educationLevels = ["Ilkogretim", "Lise", "Onlisans", "Lisans", "YuksekLisans", "Doktora"];
const contractTypes = ["TamZamanli", "YariZamanli", "BelirliSureli", "BelirsizSureli", "Stajyer", "Freelance"];
const addresses = ["İstanbul, Beşiktaş", "Ankara, Çankaya", "İzmir, Bornova", "Bursa, Nilüfer", "Antalya, Muratpaşa"];

async function main() {
  console.log('--- Kapsamlı Seed Başlatılıyor ---');
  
  // Temizlik (Çakışmaları önlemek için tüm tabloları hiyerarşik olarak temizle)
  console.log('Veritabanı temizleniyor...');
  
  // 1. Loglar, Etkinlikler ve Bildirimler
  await prisma.announcementLog.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.systemLog.deleteMany();
  await prisma.emailQueue.deleteMany();
  await prisma.HiipotaInteraction.deleteMany();
  
  // 2. Proje ve Görev Yönetimi
  await prisma.zamanKaydi.deleteMany();
  await prisma.gorevYorum.deleteMany();
  await prisma.altGorev.deleteMany();
  await prisma.gorevAtama.deleteMany();
  await prisma.gorev.deleteMany();
  await prisma.proje.deleteMany();
  await prisma.gorevDurumu.deleteMany();

  // 3. Destek Talebi (Ticket) Sistemi
  await prisma.ticketMessage.deleteMany();
  await prisma.ticketStatusHistory.deleteMany();
  await prisma.ticketFieldValue.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.ticketTemplateField.deleteMany();
  await prisma.ticketTemplate.deleteMany();
  await prisma.templatePermission.deleteMany();

  // 4. Performans ve 360 Değerlendirme
  await prisma.performanceGoal.deleteMany();
  await prisma.performanceReview.deleteMany();
  await prisma.evalResponse.deleteMany();
  await prisma.evalDraft.deleteMany();
  await prisma.evalParticipant.deleteMany();
  await prisma.evalResultArchive.deleteMany();
  await prisma.evalResult.deleteMany();
  await prisma.evalCategoryScore.deleteMany();
  await prisma.evalDevelopmentPlan.deleteMany();
  await prisma.evalPeriod.deleteMany();
  await prisma.evalQuestionTemplate.deleteMany();
  await prisma.evalTemplate.deleteMany();
  await prisma.externalReviewer.deleteMany();
  await prisma.evalAnonymousFeedback.deleteMany();
  await prisma.evalNotificationQueue.deleteMany();
  await prisma.evalPortalNotification.deleteMany();
  await prisma.evalNotificationTemplate.deleteMany();
  await prisma.evalSmsCreditHistory.deleteMany();
  await prisma.evalSmsSetting.deleteMany();
  await prisma.evalAuditLog.deleteMany();
  await prisma.bulkEvaluationHistory.deleteMany();
  await prisma.evalAttachment.deleteMany();
  await prisma.evaluationSettings.deleteMany();
  await prisma.evalNotificationSettings.deleteMany();

  // 5. İzin ve Fazla Mesai Yönetimi
  await prisma.leaveAuditLog.deleteMany();
  await prisma.leaveApproval.deleteMany();
  await prisma.leaveBackup.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.leaveBalance.deleteMany();
  await prisma.leaveType.deleteMany();
  await prisma.leaveEntitlementRule.deleteMany();
  await prisma.publicHoliday.deleteMany();
  await prisma.leaveConfig.deleteMany();
  
  await prisma.overtimeRealization.deleteMany();
  await prisma.overtimePreApproval.deleteMany();
  await prisma.overtimeAuditLog.deleteMany();
  await prisma.overtimeBudget.deleteMany();
  await prisma.overtimeConsent.deleteMany();
  await prisma.overtimeConfig.deleteMany();

  // 6. İşe Alım (ATS) ve Onboarding
  await prisma.candidate.deleteMany();
  await prisma.jobPosting.deleteMany();
  await prisma.employeeOnboardingFile.deleteMany();
  await prisma.onboardingDocumentSetting.deleteMany();
  await prisma.customOnboardingDocument.deleteMany();

  // 7. Varlıklar ve Filo Yönetimi
  await prisma.vehicleDetail.deleteMany();
  await prisma.assetAssignment.deleteMany();
  await prisma.asset.deleteMany();

  // 8. İş Akışları (Workflow)
  await prisma.workflowToken.deleteMany();
  await prisma.stepAssignee.deleteMany();
  await prisma.workflowStepInstance.deleteMany();
  await prisma.workflowInstance.deleteMany();
  await prisma.workflowStepTemplate.deleteMany();
  await prisma.workflowTemplate.deleteMany();
  await prisma.workflowDefaultAssignee.deleteMany();
  await prisma.workflowEmailTemplate.deleteMany();

  // 9. HR, Personel ve Kullanıcılar
  await prisma.bankAccount.deleteMany();
  await prisma.corporateCard.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.userConsent.deleteMany();
  await prisma.customFieldValue.deleteMany();
  await prisma.customFieldDefinition.deleteMany();
  await prisma.employeeJobHistory.deleteMany();
  await prisma.visitor.deleteMany();
  await prisma.visitorConfig.deleteMany();
  
  // Personel silmeden önce varsa self-relationları temizle (isteğe bağlı ama güvenli)
  await prisma.employee.updateMany({
    data: { 
      firstManagerId: null, 
      reportingManagerId: null, 
      leaveApprover1Id: null, 
      leaveApprover2Id: null 
    }
  });
  
  await prisma.employee.deleteMany();
  
  // Kullanıcı ve şifre işlemleri
  await prisma.twoFactorOtp.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.passwordHistory.deleteMany();
  await prisma.user.deleteMany({ where: { role: { not: 'SUPER_ADMIN' } } });
  
  // En son Tenantlar
  await prisma.tenant.deleteMany({ where: { slug: { not: 'master' } } });

  const trToEn = (text: string) => {
    return text.toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c');
  };

  const passwordHash = await bcrypt.hash('Demo123!', 10);
  const now = new Date();

  // Super Admin
  await prisma.user.upsert({
    where: { email: 'superadmin@Hiipota.com' },
    update: {},
    create: {
      username: 'superadmin@Hiipota.com',
      email: 'superadmin@Hiipota.com',
      passwordHash,
      firstName: 'Süper',
      lastName: 'Admin',
      role: 'SUPER_ADMIN',
    },
  });
  for (const cmp of companiesList) {
    const tenant = await prisma.tenant.upsert({
      where: { slug: cmp.slug },
      update: {},
      create: {
        name: cmp.name,
        slug: cmp.slug,
        maxEmployees: 100,
        activeModules: JSON.stringify([
          "performance", "performance360", "assets", "announcements", 
          "expense", "bank", "compliance", "workflows", "overtime", 
          "fleet", "recruitment", "onboarding_settings", "onboarding_tracking", "projects"
        ])
      },
    });

    console.log(`\nŞirket: ${tenant.name} oluşturuluyor...`);

    // Company Admin
    const adminEmail = `admin@${cmp.slug}.com`;
    const adminUser = await prisma.user.upsert({
      where: { username: adminEmail },
      update: {},
      create: {
        username: adminEmail,
        email: adminEmail,
        passwordHash,
        firstName: 'Şirket',
        lastName: 'Yöneticisi',
        role: 'COMPANY_ADMIN',
        tenantId: tenant.id,
      },
    });

    // Modül başına en az 4 veri kuralı için yeterli personel (min 40)
    const empCount = 40;
    const companyEmployees = [];

    for (let i = 0; i < empCount; i++) {
      const fName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const email = `${trToEn(fName)}.${trToEn(lName)}.${i}@${cmp.slug}.com`;
      
      const emp = await prisma.employee.create({
        data: {
          tenantId: tenant.id,
          firstName: fName,
          lastName: lName,
          email: email,
          department: departments[Math.floor(Math.random() * departments.length)],
          title: "Uzman",
          employmentStatus: "ACTIVE",
          photoUrl: `https://i.pravatar.cc/150?u=${email}`,
          gender: genders[Math.floor(Math.random() * genders.length)],
          birthDate: new Date(1985 + Math.floor(Math.random() * 15), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)),
          hireDate: new Date(2022, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)),
          salary: 40000 + Math.floor(Math.random() * 60000),
          iban: "TR" + Math.random().toString().slice(2, 26),
        }
      });
      companyEmployees.push(emp);

      await prisma.user.create({
        data: {
          username: email,
          email: email,
          passwordHash,
          role: 'EMPLOYEE',
          tenantId: tenant.id,
          firstName: fName,
          lastName: lName,
        }
      });
    }

    // 1. Ziyaretçiler (En az 4)
    const visitorPurposes = ["Toplantı", "Bakım/Onarım", "Mülakat", "Teslimat"];
    for (let i = 0; i < 6; i++) {
      await prisma.visitor.create({
        data: {
          tenantId: tenant.id,
          fullName: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
          company: `Dış Firma ${i + 1}`,
          purpose: visitorPurposes[i % visitorPurposes.length],
          status: i % 2 === 0 ? "INSIDE" : "OUTSIDE",
          checkIn: new Date(Date.now() - (i * 3600000)),
          hostIdsJson: JSON.stringify([companyEmployees[i].id])
        }
      });
    }

    // 2. Projeler ve Görevler (En az 4 proje, her birinde en az 4 görev)
    for (let i = 1; i <= 4; i++) {
      const proje = await prisma.proje.create({
        data: {
          sirket_id: tenant.id,
          proje_adi: `Proje - ${cmp.name} Odaklı ${i}`,
          aciklama: `Bu proje ${cmp.name} şirketinin stratejik hedefleri doğrultusunda başlatılmıştır.`,
          durum: "Aktif",
          olusturucu_id: adminUser.id,
          baslangic_tarihi: new Date()
        }
      });

      for (let j = 1; j <= 5; j++) {
        await prisma.gorev.create({
          data: {
            proje_id: proje.id,
            gorev_adi: `Görev ${j}: Alt Yapı Analizi`,
            aciklama: `Proje ${i} kapsamında detaylı analiz ve raporlama adımı.`,
            durum: j === 1 ? "Tamamlandı" : "Yapılacak",
            oncelik: j % 2 === 0 ? "Yüksek" : "Orta",
            olusturan_id: adminUser.id,
            tamamlanma_orani: j === 1 ? 100 : 0
          }
        });
      }
    }

    // 3. Varlıklar ve Araçlar (En az 4)
    for (let i = 0; i < 8; i++) {
      const isVehicle = i < 4;
      const asset = await prisma.asset.create({
        data: {
          tenantId: tenant.id,
          name: isVehicle ? `Şirket Aracı ${i + 1}` : `MacBook Pro ${i + 1}`,
          category: isVehicle ? "Araç" : "Laptop",
          serialNumber: `SN-${tenant.slug.toUpperCase()}-${i}`,
          status: "ASSIGNED",
          employeeId: companyEmployees[i].id
        }
      });

      if (isVehicle) {
        await prisma.vehicleDetail.create({
          data: {
            assetId: asset.id,
            plate: `${34 + i} ${cmp.slug.substring(0, 3).toUpperCase()} ${100 + i}`,
            primaryStatus: "ÖDENDİ",
            legalStatus: "UYUMLU",
            riskLevel: "LOW"
          }
        });
      }
    }

    // 4. İzin Talepleri (En az 4)
    let annualLeave = await prisma.leaveType.findFirst({ where: { tenantId: tenant.id, code: 'ANNUAL' } });
    if (!annualLeave) {
      annualLeave = await prisma.leaveType.create({ data: { tenantId: tenant.id, name: 'Yıllık İzin', code: 'ANNUAL', isActive: true } });
    }

    for (let i = 0; i < 6; i++) {
      await prisma.leaveRequest.create({
        data: {
          tenantId: tenant.id,
          employeeId: companyEmployees[i + 10].id,
          leaveTypeId: annualLeave.id,
          leaveTypeCode: 'ANNUAL',
          startDate: new Date(Date.now() + (i * 86400000)),
          endDate: new Date(Date.now() + ((i + 3) * 86400000)),
          workingDays: 3,
          status: i % 2 === 0 ? "APPROVED" : "PENDING",
          reason: "Kişisel ihtiyaçlar ve dinlenme."
        }
      });
    }

    // 5. Masraf Kayıtları (En az 4)
    const seedLocs = [
      { lat: 41.1127, lng: 29.0224 }, // Maslak
      { lat: 41.0422, lng: 29.0073 }, // Besiktas
      { lat: 40.9910, lng: 29.0270 }, // Kadikoy
      { lat: 41.0606, lng: 28.9877 }, // Sisli
      { lat: 41.0267, lng: 29.0150 }, // Uskudar
      { lat: 40.9780, lng: 28.8710 }  // Bakirkoy
    ];
    for (let i = 0; i < 6; i++) {
      const loc = seedLocs[i % seedLocs.length];
      await prisma.expense.create({
        data: {
          tenantId: tenant.id,
          employeeId: companyEmployees[i + 20].id,
          title: `İş Yemeği / Yol Masrafı ${i + 1}`,
          amount: 500 + (i * 250),
          currency: "TRY",
          category: "Ulaşım/Yemek",
          status: i % 3 === 0 ? "APPROVED" : "PENDING",
          latitude: loc.lat,
          longitude: loc.lng
        }
      });
    }

    // 6. Destek Talepleri (Ticket) (En az 4)
    let itTemplate = await prisma.ticketTemplate.findFirst({ where: { tenantId: tenant.id, category: 'IT' } });
    if (!itTemplate) {
      itTemplate = await prisma.ticketTemplate.create({ data: { tenantId: tenant.id, name: 'Genel IT Desteği', description: 'Teknik sorunlar', category: 'IT' } });
    }

    for (let i = 0; i < 5; i++) {
      await prisma.ticket.create({
        data: {
          tenantId: tenant.id,
          templateId: itTemplate.id,
          requesterId: adminUser.id,
          subject: `Sistem Erişim Sorunu - Vaka ${i + 1}`,
          description: "Kullanıcı sisteme giriş yaparken hata alıyor.",
          priority: i === 0 ? "CRITICAL" : "MEDIUM",
          status: i % 2 === 0 ? "OPEN" : "RESOLVED"
        }
      });
    }

    // 7. Duyurular (En az 4)
    for (let i = 1; i <= 5; i++) {
      await prisma.announcement.create({
        data: {
          tenantId: tenant.id,
          title: `Resmi Duyuru: ${cmp.name} Bilgilendirmesi ${i}`,
          content: "Şirketimizin yeni çalışma politikaları ve güncellemeleri hakkında önemli bilgilendirme.",
          status: "PUBLISHED",
          priority: i === 1 ? "URGENT" : "NORMAL",
          number: `ANN-${tenant.slug.toUpperCase()}-${i.toString().padStart(3, '0')}`
        }
      });
    }

    console.log(`- ${tenant.name} için 40 personel ve tüm modüllerde en az 4'er örnek veri oluşturuldu.`);
  }

  // Global Workflow Templates
  const onboardingSteps = [
          // İnsan Kaynakları (1-26)
          { questionText: "Personel dosyası oluşturuldu mu?", department: "İnsan Kaynakları", description: "Özlük dosyası için gerekli tüm belgelerin fiziksel veya dijital klasörde toplanması.", approverDescription: "Dosya içeriğinin eksiksiz olduğunu teyit edin.", executorDescription: "Fiziksel klasörü hazırlayın ve dijital ortama aktarın." },
          { questionText: "İş sözleşmesi imzalandı mı?", department: "İnsan Kaynakları", description: "Hukuken geçerli iş sözleşmesinin taraflarca ıslak veya e-imza ile imzalanması.", approverDescription: "İmzaların ıslak veya doğrulanmış dijital imza olduğunu kontrol edin.", executorDescription: "Sözleşmeyi çalışana gönderin ve imzalı nüshayı arşive alın." },
          { questionText: "SGK işe giriş bildirimi yapıldı mı?", department: "İnsan Kaynakları", description: "Yasal süreler içerisinde SGK portalı üzerinden giriş bildiriminin tamamlanması." },
          { questionText: "Bordro sistemine personel kaydı eklendi mi?", department: "İnsan Kaynakları", description: "Maaş ödemeleri ve yasal kesintiler için ERP/Bordro yazılımına kayıt açılması." },
          { questionText: "Kimlik fotokopisi alındı mı?", department: "İnsan Kaynakları", description: "Nüfus cüzdanı veya yeni kimlik kartının önlü arkalı kopyası." },
          { questionText: "Diploma ve sertifika fotokopileri alındı mı?", department: "İnsan Kaynakları", description: "Eğitim durumunu kanıtlayan belgelerin dosyaya eklenmesi." },
          { questionText: "Sabıka kaydı belgesi alındı mı?", department: "İnsan Kaynakları", description: "E-devlet üzerinden alınan güncel adli sicil kaydı." },
          { questionText: "Referans kontrolü tamamlandı mı?", department: "İnsan Kaynakları", description: "Önceki iş yerlerinden alınan performans ve karakter teyitleri." },
          { questionText: "İkametgah belgesi alındı mı?", department: "İnsan Kaynakları", description: "Yerleşim yeri belgesinin güncel tarihli kopyası." },
          { questionText: "İşe uygunluk sağlık raporu alındı mı?", department: "İnsan Kaynakları", description: "İş yeri hekimi veya tam teşekküllü hastaneden alınan rapor." },
          { questionText: "Sağlık sigortası başlatıldı mı?", department: "İnsan Kaynakları", description: "Tamamlayıcı veya özel sağlık sigortası poliçe girişi." },
          { questionText: "Hayat sigortası başlatıldı mı?", department: "İnsan Kaynakları", description: "Grup hayat sigortası kapsamına dahil edilmesi." },
          { questionText: "BES katılımı başlatıldı mı?", department: "İnsan Kaynakları", description: "Bireysel Emeklilik Sistemi otomatik katılım işlemlerinin yapılması." },
          { questionText: "Oryantasyon eğitimi tamamlandı mı?", department: "İnsan Kaynakları", description: "Şirket kültürü, vizyon ve misyon bilgilendirme sunumu." },
          { questionText: "Organizasyon şemasına eklendi mi?", department: "İnsan Kaynakları", description: "Hiyerarşik yapıda personelin kutucuğunun ve raporlama hattının belirlenmesi." },
          { questionText: "Banka hesap bilgisi (IBAN) alındı mı?", department: "İnsan Kaynakları", description: "Maaş ödemesi için çalışanın kendi adına açılmış banka bilgisi." },
          { questionText: "Acil durum iletişim bilgileri alındı mı?", department: "İnsan Kaynakları", description: "Kaza veya acil durumda aranacak en az 2 kişinin iletişim bilgisi." },
          { questionText: "Aile bilgileri (eş, child) alındı mı?", department: "İnsan Kaynakları", description: "AGİ ve sosyal yardımlar için gerekli aile durum beyanı." },
          { questionText: "Kişisel gelişim bütçesi tanımlandı mı?", department: "İnsan Kaynakları", description: "Yıllık eğitim ve gelişim harcamaları için ayrılan limitin atanması." },
          { questionText: "Mentor atandı mı?", department: "İnsan Kaynakları", description: "Adaptasyon sürecinde destek olacak kıdemli bir çalışma arkadaşı belirlenmesi." },
          { questionText: "Performans değerlendirme sistemine eklendi mi?", department: "İnsan Kaynakları", description: "Hedef girişleri için performans yazılımında profil açılması." },
          { questionText: "Eğitim portalı hesabı açıldı mı?", department: "İnsan Kaynakları", description: "LMS veya online eğitim platformu kullanıcı girişi." },
          { questionText: "İK self servis portal erişimi verildi mi?", department: "İnsan Kaynakları", description: "İzin talebi ve bordro görüntüleme ekranlarına erişim." },
          { questionText: "Çalışma saatleri kaydedici sisteme eklendi mi?", department: "İnsan Kaynakları", description: "PDKS veya zaman takip sistemine kayıt." },
          { questionText: "Çalışan anketi sistemine eklendi mi?", department: "İnsan Kaynakları", description: "Memnuniyet anketleri için e-posta listesine dahil edilmesi." },
          { questionText: "Çalışan önerileri sistemi erişimi verildi mi?", department: "İnsan Kaynakları", description: "İnovasyon ve öneri kutusu dijital platform yetkisi." },

          // IT (27-61)
          { questionText: "Kurumsal e-posta hesabı açıldı mı?", department: "IT", description: "isim.soyisim@sirket.com formatında hesap oluşturulması." },
          { questionText: "E-posta imzası oluşturuldu mu?", department: "IT", description: "Kurumsal kimliğe uygun standart imza şablonunun kurulması." },
          { questionText: "Bilgisayar/laptop tahsis edildi mi?", department: "IT", description: "Donanımın fiziksel olarak teslim edilmesi ve zimmetlenmesi." },
          { questionText: "Monitör tahsis edildi mi?", department: "IT", description: "Ekran donanımının kurulumu." },
          { questionText: "Klavye ve mouse verildi mi?", department: "IT", description: "Giriş birimlerinin eksiksiz teslimi." },
          { questionText: "Kulaklık/headset verildi mi?", department: "IT", description: "Toplantılar için gerekli ses donanımı." },
          { questionText: "Webcam verildi mi?", department: "IT", description: "Harici kamera ihtiyacı varsa karşılanması." },
          { questionText: "Laptop çantası verildi mi?", department: "IT", description: "Taşıma ve koruma ekipmanı." },
          { questionText: "Kullanıcı adı ve şifre oluşturuldu mu?", department: "IT", description: "Domain (AD) ve sistem giriş bilgileri." },
          { questionText: "Ağ erişim yetkisi verildi mi?", department: "IT", description: "Şirket içi Wi-Fi ve kablolu ağ yetkilendirmesi." },
          { questionText: "VPN erişimi açıldı mı?", department: "IT", description: "Uzaktan çalışma için güvenli tünel erişimi." },
          { questionText: "Gerekli yazılım lisansları atandı mı?", department: "IT", description: "Office, Adobe vb. lisansların kullanıcıya atanması." },
          { questionText: "Antivirüs yazılımı kuruldu mu?", department: "IT", description: "Endpoint security yazılımının aktif edilmesi." },
          { questionText: "Uzak masaüstü erişimi açıldı mı?", department: "IT", description: "Gerekli sunuculara RDP yetkisi." },
          { questionText: "Cloud depolama hesabı açıldı mı?", department: "IT", description: "OneDrive, Google Drive veya Dropbox kurumsal hesabı." },
          { questionText: "Şirket içi yazılımlara erişim verildi mi?", department: "IT", description: "Portal, Intranet vb. erişimler." },
          { questionText: "CRM sistemine kullanıcı eklendi mi?", department: "IT", description: "Salesforce, Dynamics vb. müşteri yönetim sistemi yetkisi." },
          { questionText: "ERP sistemine kullanıcı eklendi mi?", department: "IT", description: "SAP, Oracle, Logo vb. kaynak planlama yetkisi." },
          { questionText: "Proje yönetim araçlarına kullanıcı eklendi mi?", department: "IT", description: "Jira, Asana, Trello vb. platformlar." },
          { questionText: "Kurumsal mesajlaşma hesabı açıldı mı?", department: "IT", description: "Slack, Microsoft Teams veya Discord hesabı." },
          { questionText: "Video konferans sistemi hesabı açıldı mı?", department: "IT", description: "Zoom, Webex veya Meet yetkilendirmesi." },
          { questionText: "E-posta gruplarına eklendi mi?", department: "IT", description: "Departman ve duyuru dağıtım listelerine (Distribution Lists) ekleme." },
          { questionText: "Dahili telefon hattı açıldı mı?", department: "IT", description: "Masaüstü IP telefon ve dahili numara tahsisi." },
          { questionText: "Santral sistemine numara tanımlandı mı?", department: "IT", description: "Dış arama ve karşılama sisteminde isimlendirme." },
          { questionText: "Dosya sunucusu klasör yetkileri verildi mi?", department: "IT", description: "Departman klasörlerine okuma/yazma yetkisi." },
          { questionText: "Yazıcı/fotokopi kullanım kodu verildi mi?", department: "IT", description: "Güvenli baskı için PIN veya kart eşleştirmesi." },
          { questionText: "Mobil cihaz yönetim sistemine kayıt yapıldı mı?", department: "IT", description: "MDM (Intune, MobileIron) kaydının yapılması." },
          { questionText: "PowerBI/Tableau erişimi verildi mi?", department: "IT", description: "Raporlama ve veri analitiği araçları yetkisi." },
          { questionText: "Veritabanı erişim yetkisi verildi mi?", department: "IT", description: "Gerekiyorsa SQL veya NoSQL DB erişim izinleri." },
          { questionText: "GitHub/GitLab hesabına eklendi mi?", department: "IT", description: "Kod depolarına erişim yetkisi." },
          { questionText: "E-imza yetkisi verildi mi?", department: "IT", description: "Dijital imza sertifikası ve dongle teslimi." },
          { questionText: "İnternet erişim yetkisi verildi mi?", department: "IT", description: "Proxy veya Firewall üzerinde internet profilinin açılması." },
          { questionText: "Web sitesi admin paneli erişimi verildi mi?", department: "IT", description: "CMS (WordPress vb.) yetkilendirmesi." },
          { questionText: "Şirket cep telefonu verildi mi?", department: "IT", description: "Mobil cihazın zimmetle teslimi." },
          { questionText: "Cep telefonu hattı açıldı mı?", department: "IT", description: "Kurumsal GSM hattının aktif edilmesi." },

          // İdari İşler (62-83)
          { questionText: "Kırtasiye malzemeleri verildi mi?", department: "İdari İşler", description: "Defter, kalem, zımba vb. temel ofis araçları." },
          { questionText: "Çalışma masası tahsis edildi mi?", department: "İdari İşler", description: "Ofis içerisinde belirlenmiş çalışma lokasyonu." },
          { questionText: "Çalışma sandalyesi tahsis edildi mi?", department: "İdari İşler", description: "Ergonomik koltuk teslimi." },
          { questionText: "Dolap/kişisel alan tahsis edildi mi?", department: "İdari İşler", description: "Kilitli dolap veya keson anahtarı teslimi." },
          { questionText: "Masa lambası verildi mi?", department: "İdari İşler", description: "Aydınlatma ekipmanı." },
          { questionText: "Çöp kutusu ve organizer verildi mi?", department: "İdari İşler", description: "Masa düzenleyici ekipmanlar." },
          { questionText: "Yemek kartı verildi mi?", department: "İdari İşler", description: "Multinet, Sodexo, Ticket vb. kart teslimi." },
          { questionText: "Servis güzergahına eklendi mi?", department: "İdari İşler", description: "Personel taşıma sisteminde durak belirleme." },
          { questionText: "Telefon rehberine eklendi mi?", department: "İdari İşler", description: "Şirket içi iletişim listesinin güncellenmesi." },
          { questionText: "Şirket içi ilan panosu erişimi verildi mi?", department: "İdari İşler", description: "Dijital veya fiziksel pano kullanım yetkisi." },
          { questionText: "Ofis anahtarı verildi mi?", department: "İdari İşler", description: "Giriş kapısı veya özel oda anahtarları." },
          { questionText: "Dosya dolabı anahtarı verildi mi?", department: "İdari İşler", description: "Arşiv veya dolap erişimi." },
          { questionText: "Zimmet formları dolduruldu mu?", department: "İdari İşler", description: "Teslim edilen tüm ekipmanların imza karşılığı belgelenmesi." },
          { questionText: "Toplantı odası rezervasyon yetkisi verildi mi?", department: "İdari İşler", description: "Outlook veya özel yazılım üzerinde oda ayırtma yetkisi." },
          { questionText: "Araç rezervasyon sistemi erişimi verildi mi?", department: "İdari İşler", description: "Havuz araçları kullanım yetkisi." },
          { questionText: "Seyahat rezervasyon sistemi hesabı açıldı mı?", department: "İdari İşler", description: "Uçak ve otel rezervasyon platformu." },
          { questionText: "Kurye/kargo hesabı yetkisi verildi mi?", department: "İdari İşler", description: "Gönderi yapabilme yetkisi." },
          { questionText: "Şirket aracı tahsis edildi mi?", department: "İdari İşler", description: "Kişisel kullanım veya operasyonel araç teslimi." },
          { questionText: "Yakıt kartı verildi mi?", department: "İdari İşler", description: "Shell, Opet vb. taşıt tanıma sistemi." },
          { questionText: "Şoför görevlendirildi mi?", department: "İdari İşler", description: "Gerekli durumlarda ulaşım desteği sağlanması." },
          { questionText: "İş kıyafeti/üniforma verildi mi?", department: "İdari İşler", description: "Kurumsal kıyafetlerin bedenine göre teslimi." },
          { questionText: "İş ayakkabısı/bot verildi mi?", department: "İdari İşler", description: "İş güvenliğine uygun ayakkabı teslimi." },

          // Güvenlik (84-91)
          { questionText: "Kimlik kartı/personel kartı verildi mi?", department: "Güvenlik", description: "Resimli kurumsal kimlik kartı basımı." },
          { questionText: "Bina giriş kartı/anahtar verildi mi?", department: "Güvenlik", description: "Turnike ve kapı geçişleri için RFID kart." },
          { questionText: "Otopark kartı verildi mi?", department: "Güvenlik", description: "Araç girişi için HGS veya kart tanımlama." },
          { questionText: "Personel fotoğrafı çekildi mi?", department: "Güvenlik", description: "Sistem ve kart için profesyonel çekim." },
          { questionText: "Biyometrik sistem kaydı yapıldı mı?", department: "Güvenlik", description: "Parmak izi veya yüz tanıma kaydı." },
          { questionText: "Güvenlik brifing eğitimi verildi mi?", department: "Güvenlik", description: "Bina giriş-çıkış ve acil durum prosedürleri." },
          { questionText: "Alarm sistemi şifresi verildi mi?", department: "Güvenlik", description: "Sorumlu alanlar için alarm kodu." },
          { questionText: "CCTV sistemi erişimi verildi mi?", department: "Güvenlik", description: "Kamera izleme yetkisi (Gerekliyse)." },

          // İSG (92-97)
          { questionText: "İş güvenliği eğitimi verildi mi?", department: "İSG", description: "Yasal zorunlu temel İSG eğitimi." },
          { questionText: "Yangın eğitimi verildi mi?", department: "İSG", description: "Tahliye ve söndürme ekipmanları kullanımı." },
          { questionText: "İlk yardım eğitimi verildi mi?", department: "İSG", description: "Temel yaşam desteği bilgilendirmesi." },
          { questionText: "Kask/baret verildi mi?", department: "İSG", description: "Kafa koruyucu donanım." },
          { questionText: "Koruyucu eldiven verildi mi?", department: "İSG", description: "El koruyucu donanım." },
          { questionText: "Koruyucu gözlük verildi mi?", department: "İSG", description: "Göz koruyucu donanım." },

          // Hukuk (98-99)
          { questionText: "KVKK/gizlilik eğitimi verildi mi?", department: "Hukuk", description: "Veri gizliliği ve yasal sorumluluklar eğitimi." },
          { questionText: "İmza sirküsü hazırlandı mı?", department: "Hukuk", description: "Noter tasdikli yetki belgesine dahil edilmesi." },

          // Muhasebe (100-108)
          { questionText: "IBAN bilgisi sisteme girildi mi?", department: "Muhasebe", description: "Banka talimatları için sistem kaydı." },
          { questionText: "Vergi levhası bilgileri alındı mı?", department: "Muhasebe", description: "Mali kayıtlar için gerekli dokümanlar." },
          { questionText: "Masraf kartı/kredi kartı verildi mi?", department: "Muhasebe", description: "Temsil ve ağırlama harcamaları için kart." },
          { questionText: "Ön ödeme/avans sistemi kuruldu mu?", department: "Muhasebe", description: "Harcama talebi oluşturma yetkisi." },
          { questionText: "Kasa erişim yetkisi verildi mi?", department: "Muhasebe", description: "Nakit kasa yönetimi yetkisi." },
          { questionText: "Banka hesabı için yetki verildi mi?", department: "Muhasebe", description: "İnternet bankacılığı görüntüleme/işlem yetkisi." },
          { questionText: "Çek/senet imza yetkisi verildi mi?", department: "Muhasebe", description: "Mali kıymetli evrak imza yetkisi." },
          { questionText: "Maaş ve ücret bilgileri sisteme girildi mi?", department: "Muhasebe", description: "Ödeme listesine ekleme." },
          { questionText: "Fatura sistemine kullanıcı eklendi mi?", department: "Muhasebe", description: "E-fatura/e-arşiv portal yetkisi." },

          // Diğer (109-118)
          { questionText: "Departman sistemlerine erişim açıldı mı?", department: "İlgili Departman", description: "Birim içi özel yazılım ve klasörler." },
          { questionText: "Yetki matrisi güncellendi mi?", department: "İlgili Departman", description: "Görev tanımları ve yetki sınırlarının belirlenmesi." },
          { questionText: "Sosyal medya hesaplarına yetki verildi mi?", department: "Pazarlama/Satış", description: "Meta Business, LinkedIn Page yetkisi." },
          { questionText: "Pazarlama otomasyon araçları erişimi verildi mi?", department: "Pazarlama/Satış", description: "HubSpot, Mailchimp vb." },
          { questionText: "Müşteri ziyaret kartı verildi mi?", department: "Pazarlama/Satış", description: "Kurumsal kartvizit basımı ve teslimi." },
          { questionText: "Tedarikçi portalı erişimi verildi mi?", department: "Satınalma", description: "Dış alım ve ihale sistemleri." },
          { questionText: "Stok yönetim sistemi erişimi verildi mi?", department: "Lojistik", description: "Depo ve envanter yazılımı." },
          { questionText: "Kalite yönetim sistemine kullanıcı eklendi mi?", department: "Kalite", description: "ISO ve dökümantasyon sistemi." },
          { questionText: "Müşteri hizmetleri yazılımı erişimi verildi mi?", department: "Müşteri Hizmetleri", description: "Zendesk, Freshdesk vb." },
          { questionText: "Basın kartı/akreditasyon işlemleri tamamlandı mı?", department: "Kurumsal İletişim", description: "Dış kurumlarla ilgili tanıtım kartları." }
  ].map(s => ({
    ...s,
    approverDescription: (s as any).approverDescription || "Lütfen işlemin doğruluğunu ve kurumsal standartlara uygunluğunu teyit edin.",
    executorDescription: (s as any).executorDescription || "Lütfen belirtilen görevi eksiksiz tamamlayın ve gerekli kayıtları oluşturun."
  }));

  const globalOnboarding = await prisma.workflowTemplate.create({
    data: {
      name: "Kurumsal İşe Giriş Süreci (Full)",
      type: "ONBOARDING",
      steps: {
        create: onboardingSteps
      }
    }
  });

  const offboardingSteps = [
          { questionText: "Personel dosyası arşivlendi mi?", department: "İnsan Kaynakları", description: "Çalışanın tüm evraklarının pasif arşive taşınması." },
          { questionText: "İş sözleşmesi feshedildi mi?", department: "Hukuk/İK", description: "Fesih ihbarnamesi veya ibranamenin imzalanması." },
          { questionText: "SGK işten çıkış bildirimi yapıldı mı?", department: "İnsan Kaynakları", description: "Yasal 10 günlük süre içinde çıkış bildirilmesi." },
          { questionText: "Tüm şirket malzemeleri iade alındı mı?", department: "İdari İşler", description: "Laptop, telefon, anahtar vb. geri alımı." },
          { questionText: "Zimmet formları kapatıldı mı?", department: "IT/İdari İşler", description: "Teslim tutanaklarının 'iade edildi' olarak güncellenmesi." },
          { questionText: "Devir-teslim tutanağı hazırlandı mı?", department: "İlgili Departman", description: "İşlerin ve şifrelerin yeni sorumluya aktarılması." },
          { questionText: "İş çıkış evrakları hazırlandı mı?", department: "İnsan Kaynakları", description: "Bonservis, çalışma belgesi vb. teslimi." },
          { questionText: "Kalan izin hakları hesaplanıp ödendi mi?", department: "Muhasebe/İK", description: "Kullanılmayan yıllık izinlerin paraya çevrilmesi." },
          { questionText: "İşten ayrılış röportajı yapıldı mı?", department: "İnsan Kaynakları", description: "Ayrılma nedenlerinin ve geri bildirimlerin alınması." },
          { questionText: "Son maaş ve tazminatlar ödendi mi?", department: "Muhasebe", description: "Kıdem, ihbar ve hakedişlerin banka hesabına yatırılması." }
  ].map(s => ({
    ...s,
    approverDescription: "Lütfen çıkış işleminin tüm yasal ve operasyonel gereklilikleri karşıladığını teyit edin.",
    executorDescription: "Lütfen ilgili çıkış adımını tamamlayın ve belgeleri sisteme yükleyin."
  }));

  const globalOffboarding = await prisma.workflowTemplate.create({
    data: {
      name: "Kurumsal İşten Çıkış Süreci",
      type: "OFFBOARDING",
      steps: {
        create: offboardingSteps
      }
    }
  });

  console.log('\n--- Örnek Süreç Oluşturuluyor ---');
  const exampleTenant = await prisma.tenant.findUnique({ where: { slug: 'teknopark' } });
  const exampleEmployee = await prisma.employee.findFirst({ where: { tenantId: exampleTenant.id, employmentStatus: 'ACTIVE' } });
  const exampleTemplate = await prisma.workflowTemplate.findFirst({ where: { name: "Kurumsal İşe Giriş Süreci (Full)" }, include: { steps: true } });
  const exampleAdmin = await prisma.user.findFirst({ where: { tenantId: exampleTenant.id, role: 'COMPANY_ADMIN' } });

  if (exampleEmployee && exampleTemplate && exampleAdmin) {
    const instance = await prisma.workflowInstance.create({
      data: {
        tenantId: exampleTenant.id,
        employeeId: exampleEmployee.id,
        workflowTemplateId: exampleTemplate.id,
        status: "IN_PROGRESS"
      }
    });

    // İlk 5 adımı örnek olarak başlatalım
    for (const step of exampleTemplate.steps.slice(0, 5)) {
      const stepInstance = await prisma.workflowStepInstance.create({
        data: {
          workflowInstanceId: instance.id,
          stepTemplateId: step.id,
          status: "PENDING_APPROVAL"
        }
      });

      await prisma.stepAssignee.create({
        data: {
          stepInstanceId: stepInstance.id,
          userId: exampleAdmin.id,
          role: "APPROVER"
        }
      });

      await prisma.workflowToken.create({
        data: {
          stepInstanceId: stepInstance.id,
          userId: exampleAdmin.id,
          token: `example-token-${step.id}`,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      });
    }
    console.log(`- ${exampleEmployee.firstName} ${exampleEmployee.lastName} için örnek süreç oluşturuldu.`);
  }

  // --- Varsayılan E-posta Şablonları ---
  console.log('\n--- Varsayılan E-posta Şablonları Oluşturuluyor ---');
  const defaultEmails = [
    {
      type: "ONBOARDING_ACTION",
      subject: "Yeni Personel İşe Giriş Süreci: {{employee_name}}",
      body: `
<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; color: #1e293b;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #4f46e5; font-size: 24px; margin: 0;">Hiipota Workflow</h1>
    <p style="color: #64748b; font-size: 14px; margin-top: 5px;">Personel Hareketleri Yönetim Sistemi</p>
  </div>
  
  <p style="font-size: 16px; line-height: 1.6;">Sayın <strong>{{recipient_name}}</strong>,</p>
  <p style="font-size: 15px; line-height: 1.6; color: #475569;">
    Şirketimize yeni katılan <strong>{{employee_name}}</strong> için başlatılan <strong>{{workflow_name}}</strong> süreci kapsamında bir görev atamanız bulunmaktadır.
  </p>

  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 25px 0;">
    <p style="margin: 0; font-size: 12px; font-weight: bold; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.05em;">Bekleyen Adım</p>
    <p style="margin: 8px 0 0 0; font-size: 18px; font-weight: 700; color: #0f172a;">{{step_name}}</p>
    
    <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
      <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #64748b; font-style: italic;">
        <strong>Talimat:</strong> {{step_instruction}}
      </p>
    </div>
  </div>

  <p style="font-size: 14px; color: #64748b; line-height: 1.6;">
    İşlemi tamamlamak veya durumu güncellemek için lütfen aşağıdaki butona tıklayarak sisteme giriş yapınız.
  </p>

  <div style="text-align: center; margin: 35px 0;">
    <a href="{{action_url}}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);">İşlemi Görüntüle</a>
  </div>

  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #f1f5f9; text-align: center;">
    <p style="margin: 0; font-size: 12px; color: #94a3b8;">
      Bu bildirim <strong>{{workflow_name}}</strong> akışı gereği otomatik olarak gönderilmiştir.<br>
      © 2026 Hiipota - Tüm Hakları Saklıdır.
    </p>
  </div>
</div>
      `.trim()
    },
    {
      type: "OFFBOARDING_ACTION",
      subject: "Personel İşten Ayrılış Süreci: {{employee_name}}",
      body: `
<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; color: #1e293b;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #e11d48; font-size: 24px; margin: 0;">Hiipota Workflow</h1>
    <p style="color: #64748b; font-size: 14px; margin-top: 5px;">İşten Ayrılış (Offboarding) Kontrol Listesi</p>
  </div>
  
  <p style="font-size: 16px; line-height: 1.6;">Sayın <strong>{{recipient_name}}</strong>,</p>
  <p style="font-size: 15px; line-height: 1.6; color: #475569;">
    Şirketimizden ayrılmakta olan <strong>{{employee_name}}</strong> için yürütülen çıkış süreci kapsamında bir görev onayınız/işleminiz beklemektedir.
  </p>

  <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 24px; margin: 25px 0;">
    <p style="margin: 0; font-size: 12px; font-weight: bold; color: #e11d48; text-transform: uppercase; letter-spacing: 0.05em;">Çıkış İşlemi Adımı</p>
    <p style="margin: 8px 0 0 0; font-size: 18px; font-weight: 700; color: #9f1239;">{{step_name}}</p>
    
    <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #fecdd3;">
      <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #9f1239; font-style: italic;">
        <strong>Önemli Talimat:</strong> {{step_instruction}}
      </p>
    </div>
  </div>

  <p style="font-size: 14px; color: #64748b; line-height: 1.6;">
    Sürecin yasal süreler içerisinde tamamlanması kritik önem arz etmektedir. Lütfen butona tıklayarak işlemi sonuçlandırın.
  </p>

  <div style="text-align: center; margin: 35px 0;">
    <a href="{{action_url}}" style="display: inline-block; background-color: #e11d48; color: #ffffff; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 15px;">İşlemi Onayla</a>
  </div>

  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #f1f5f9; text-align: center;">
    <p style="margin: 0; font-size: 12px; color: #94a3b8;">
      Bu bildirim Hiipota çıkış prosedürleri kapsamında gönderilmiştir.
    </p>
  </div>
</div>
      `.trim()
    },
    {
      type: "REMINDER",
      subject: "HATIRLATMA: Bekleyen {{workflow_name}} İşlemi",
      body: `
<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background-color: #fffbeb; border-radius: 16px; border: 1px solid #fde68a; color: #1e293b;">
  <p style="font-size: 16px; line-height: 1.6;">Sayın <strong>{{recipient_name}}</strong>,</p>
  <p style="font-size: 15px; line-height: 1.6; color: #92400e;">
    Daha önce iletilmiş olan <strong>{{employee_name}}</strong> - <strong>{{step_name}}</strong> göreviniz henüz tamamlanmamıştır.
  </p>

  <p style="font-size: 14px; color: #b45309; margin: 20px 0;">
    Sürecin aksamaması adına lütfen ilgili işlemi en kısa sürede sonuçlandırınız.
  </p>

  <div style="text-align: center; margin: 30px 0;">
    <a href="{{action_url}}" style="display: inline-block; background-color: #d97706; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">Hemen İncele</a>
  </div>
</div>
      `.trim()
    }
  ];

  for (const email of defaultEmails) {
    const existing = await prisma.workflowEmailTemplate.findFirst({
      where: { tenantId: null, type: email.type }
    });
    if (existing) {
      await prisma.workflowEmailTemplate.update({
        where: { id: existing.id },
        data: email
      });
    } else {
      await prisma.workflowEmailTemplate.create({
        data: { ...email, tenantId: null }
      });
    }
  }

  // --- Sabit Test Verileri (Her zaman olması istenen) ---
  await seedFixedTestData(passwordHash);

  console.log('\n--- Seed Başarıyla Tamamlandı ---');
}

async function seedFixedTestData(passwordHash: string) {
  console.log('\n--- Sabit Test Verileri Enjeksiyonu Başlatılıyor ---');

  // 1. Tenant bul (Teknopark Bilişim)
  let tenant = await prisma.tenant.findUnique({
    where: { slug: 'teknopark' }
  });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'TeknoPark Bilişim',
        slug: 'teknopark',
        maxEmployees: 100,
        activeModules: JSON.stringify([
          "performance", "performance360", "assets", "announcements", 
          "expense", "bank", "compliance", "workflows", "overtime", 
          "fleet", "recruitment", "onboarding_settings", "onboarding_tracking", "projects"
        ])
      }
    });
  }

  // 2. Admin Kullanıcı bul
  let adminUser = await prisma.user.findFirst({
    where: { tenantId: tenant.id, role: 'COMPANY_ADMIN' }
  });

  if (!adminUser) {
    adminUser = await prisma.user.create({
      data: {
        username: 'admin@teknopark.com',
        email: 'admin@teknopark.com',
        passwordHash,
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
        role: 'COMPANY_ADMIN',
        tenantId: tenant.id
      }
    });
  }

  // 1. HR PERSONEL: Melis Yılmaz
  const melisEmail = 'melis.yilmaz@teknopark.com';
  let melis = await prisma.employee.upsert({
    where: { email: melisEmail },
    update: {},
    create: {
      tenantId: tenant.id,
      firstName: 'Melis',
      lastName: 'Yılmaz',
      email: melisEmail,
      phone: '0532 111 22 33',
      department: 'Yazılım',
      title: 'Senior Software Engineer',
      employmentStatus: 'ACTIVE',
      gender: 'FEMALE',
      birthDate: new Date(1992, 4, 15),
      hireDate: new Date(2021, 0, 10),
      salary: 85000,
      contractType: 'TamZamanli'
    }
  });

  await prisma.user.upsert({
    where: { username: melisEmail },
    update: {},
    create: {
      username: melisEmail,
      email: melisEmail,
      passwordHash,
      role: 'EMPLOYEE',
      tenantId: tenant.id
    }
  });

  // 2. ZIYARETÇI: Caner Demir
  await prisma.visitor.create({
    data: {
      tenantId: tenant.id,
      fullName: 'Caner Demir',
      company: 'NetData Solutions',
      purpose: 'Proje Toplantısı',
      hostIdsJson: JSON.stringify([melis.id]),
      targetDepartment: 'Yazılım',
      status: 'INSIDE',
      checkIn: new Date(),
      phone: '0544 555 66 77'
    }
  });

  // 3. PROJE: E-Ticaret Mobil Uygulama
  const proje = await prisma.proje.create({
    data: {
      sirket_id: tenant.id,
      proje_adi: 'E-Ticaret Mobil Uygulama',
      aciklama: 'React Native ile geliştirilen yeni nesil alışveriş uygulaması.',
      durum: 'Aktif',
      baslangic_tarihi: new Date(),
      olusturucu_id: adminUser.id
    }
  });

  // 4. GÖREV: Ana Sayfa Tasarımı
  await prisma.gorev.create({
    data: {
      proje_id: proje.id,
      gorev_adi: 'Ana Sayfa Tasarımı',
      aciklama: 'Kullanıcı dostu, modern bir ana sayfa arayüz tasarımı (Figma).',
      durum: 'Yapılacak',
      oncelik: 'Yüksek',
      olusturan_id: adminUser.id,
      baslangic_tarihi: new Date(),
      bitis_tarihi: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      tamamlanma_orani: 0
    }
  });

  // 5. ARAÇ: 34 ABC 123
  const vehicleAsset = await prisma.asset.create({
    data: {
      tenantId: tenant.id,
      name: 'Tesla Model Y',
      category: 'Araç',
      serialNumber: 'VIN-TESLA-123456789',
      status: 'AVAILABLE'
    }
  });

  await prisma.vehicleDetail.create({
    data: {
      assetId: vehicleAsset.id,
      plate: '34 ABC 123',
      primaryStatus: 'ÖDENDİ',
      legalStatus: 'UYUMLU',
      vehicleType: 'Binek',
      ownershipType: 'Şirket',
      modelYear: '2024',
      inspectionDate: new Date(2024, 0, 1),
      inspectionEnd: new Date(2026, 0, 1),
      riskLevel: 'LOW'
    }
  });

  // 6. İZİN TALEBI: Yıllık İzin
  let leaveType = await prisma.leaveType.findFirst({
    where: { tenantId: tenant.id, code: 'ANNUAL' }
  });

  if (!leaveType) {
    leaveType = await prisma.leaveType.create({
      data: {
        tenantId: tenant.id,
        name: 'Yıllık İzin',
        code: 'ANNUAL',
        isActive: true,
        requiresApproval: true
      }
    });
  }

  await prisma.leaveRequest.create({
    data: {
      tenantId: tenant.id,
      employeeId: melis.id,
      leaveTypeId: leaveType.id,
      leaveTypeCode: 'ANNUAL',
      startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      workingDays: 5,
      status: 'PENDING',
      reason: 'Aile ziyareti ve dinlenme.'
    }
  });

  // 7. MASRAF: Müşteri Öğle Yemeği
  await prisma.expense.create({
    data: {
      tenantId: tenant.id,
      employeeId: melis.id,
      title: 'Müşteri Öğle Yemeği - NetData Toplantısı',
      amount: 1250.50,
      currency: 'TRY',
      category: 'Yemek',
      status: 'PENDING',
      latitude: 41.0422,
      longitude: 29.0073
    }
  });

  // 8. DESTEK TALEBİ: VPN Bağlantı Sorunu
  let ticketTemplate = await prisma.ticketTemplate.findFirst({
    where: { tenantId: tenant.id, category: 'IT' }
  });

  if (!ticketTemplate) {
    ticketTemplate = await prisma.ticketTemplate.create({
      data: {
        tenantId: tenant.id,
        name: 'IT Destek Talebi',
        description: 'Teknik sorunlar için talep oluşturun.',
        category: 'IT'
      }
    });
  }

  await prisma.ticket.create({
    data: {
      tenantId: tenant.id,
      templateId: ticketTemplate.id,
      requesterId: adminUser.id,
      subject: 'VPN Bağlantı Sorunu',
      description: 'Ofis dışından VPN bağlantısı sağlanırken "Authentication Failed" hatası alınıyor.',
      priority: 'HIGH',
      status: 'OPEN'
    }
  });

  console.log('- Sabit test verileri başarıyla eklendi.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
