import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const targetSlugs = ["tekno-park", "teknopark"];

  for (const companySlug of targetSlugs) {
    console.log(`'${companySlug}' sirketi icin ULTRA GERCEKCI seed islemi baslatiliyor...`);
    const suffix = Date.now().toString().slice(-4);

    let tenant = await prisma.tenant.findFirst({ where: { slug: companySlug } });
    if (!tenant) {
      tenant = await prisma.tenant.create({
        data: { 
          name: companySlug === "tekno-park" ? "Tekno Park" : "TeknoPark Bilişim", 
          slug: companySlug,
          settingsJson: JSON.stringify({
            personelMovements: { daily_email_limit: 100, reminder_interval_hours: 12 }
          })
        }
      });
    }
    const tenantId = tenant.id;

    // ESKI VERILERI TEMIZLE (Sadece bu tenant'a ait verileri sil)
    // Sıralama önemli: Foreign key kısıtlamaları nedeniyle önce bağlı tabloları silmeliyiz.
    await prisma.leaveBalance.deleteMany({ where: { tenantId } });
    await prisma.leaveRequest.deleteMany({ where: { tenantId } });
    await prisma.expense.deleteMany({ where: { tenantId } });
    await (prisma as any).vehicleDetail.deleteMany({ where: { asset: { tenantId } } });
    await (prisma.asset as any).deleteMany({ where: { tenantId } });
    await (prisma as any).performanceReview.deleteMany({ where: { tenantId } });
    await prisma.performanceGoal.deleteMany({ where: { tenantId } });
    await prisma.workflowInstance.deleteMany({ where: { tenantId } });
    await prisma.workflowTemplate.deleteMany({ where: { tenantId } });
    await (prisma as any).surveyResponse.deleteMany({ where: { survey: { tenantId } } });
    await (prisma as any).survey.deleteMany({ where: { tenantId } });
    await prisma.candidate.deleteMany({ where: { tenantId } });
    await prisma.jobPosting.deleteMany({ where: { tenantId } });
    await prisma.overtimePreApproval.deleteMany({ where: { tenantId } });
    await prisma.ticket.deleteMany({ where: { tenantId } });
    await prisma.ticketTemplate.deleteMany({ where: { tenantId } });
    await prisma.employee.deleteMany({ where: { tenantId } });

    console.log(`${companySlug} icin eski veriler temizlendi.`);

    // 2. Admin Kullanici (Varsa dokunma, yoksa yarat)
    let admin = await prisma.user.findFirst({ where: { tenantId, role: "COMPANY_ADMIN" } });
    if (!admin) {
      admin = await prisma.user.create({
        data: {
          email: `admin@${companySlug.replace("-", "")}.com`,
          username: `admin_${companySlug.replace("-", "")}`,
          passwordHash: "$2a$10$7zVpQ.0/p6k7C1K.XJ3yG.uP6q6K7C1K.XJ3yG.uP6q6", // dummy
          role: "COMPANY_ADMIN",
          tenantId
        }
      });
    }

    // 3. Personeller (50)
    const depts = ["Yazılım Geliştirme", "İnsan Kaynakları", "Satış & Pazarlama", "Finans & Muhasebe", "Operasyon", "Ar-Ge"];
    const titles = ["Kıdemli Yazılım Mühendisi", "İK Uzmanı", "Satış Yöneticisi", "Finans Analisti", "Proje Müdürü", "Takım Lideri"];
    const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"];
    const contractTypes = ["BELIRSIZ_SURELI", "BELIRLI_SURELI"];
    
    const addresses = [
      "Kadıköy, İstanbul", "Çankaya, Ankara", "Konak, İzmir", "Nilüfer, Bursa", "Muratpaşa, Antalya",
      "Sarıyer, İstanbul", "Beşiktaş, İstanbul", "Üsküdar, İstanbul", "Bornova, İzmir", "Etimesgut, Ankara"
    ];

    const firstNames = ["Ahmet", "Mehmet", "Ayşe", "Fatma", "Can", "Elif", "Burak", "Selin", "Murat", "Zeynep", "Hakan", "Merve", "Gökhan", "Ebru", "Deniz", "Kaan", "Buse", "Emre", "Aslı", "Onur"];
    const lastNames = ["Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Öztürk", "Aydın", "Arslan", "Koç", "Kurt", "Özdemir", "Tekin", "Güler", "Yalçın", "Avcı", "Sarı", "Yıldız", "Acar", "Yavuz", "Kaplan"];

    const employees = [];
    for (let i = 1; i <= 50; i++) {
      const isMale = i % 20 < 10;
      const fName = firstNames[i % 20];
      const lName = lastNames[i % 20];

      const emp = await prisma.employee.create({
        data: {
          tenantId,
          firstName: fName,
          lastName: lName,
          email: `emp${i}_${companySlug}@hiipota.com`,
          phone: `0532 ${100 + i} ${20 + i} ${30 + i}`,
          nationalId: `123456789${(10 + i).toString().slice(-2)}`,
          department: depts[i % depts.length],
          title: titles[i % titles.length],
          employmentStatus: "ACTIVE",
          gender: isMale ? "ERKEK" : "KADIN",
          birthDate: new Date(1985 + (i % 15), i % 12, (i % 28) + 1),
          address: addresses[i % addresses.length],
          bloodType: bloodTypes[i % bloodTypes.length],
          emergencyName: i % 2 === 0 ? "Eşi" : "Kardeşi",
          emergencyPhone: `0544 ${200 + i} ${40 + i} ${60 + i}`,
          educationLevel: i % 4 === 0 ? "Doktora" : i % 3 === 0 ? "Yüksek Lisans" : "Lisans",
          hireDate: new Date(2022, i % 12, (i % 28) + 1),
          seniorityDate: new Date(2022, i % 12, (i % 28) + 1),
          contractType: contractTypes[i % 2],
          salary: 45000 + (i * 1250),
          salaryType: "NET",
          iban: `TR76 0006 2000 0001 2345 ${1000 + i}`,
          photoUrl: `https://i.pravatar.cc/150?u=emp${i}_${companySlug}`
        }
      });
      employees.push(emp);
    }
    console.log(`${companySlug} icin 50 Personel tamam.`);

    // 4. Izinler
    const leaveType = await prisma.leaveType.findFirst({ where: { tenantId, name: "Yıllık Ücretli İzin" } }) || 
      await prisma.leaveType.create({
        data: { tenantId, name: `Yıllık Ücretli İzin`, code: `ANNUAL_TP_${suffix}`, isActive: true }
      });
      
    for (let i = 1; i <= 30; i++) {
      const emp = employees[i % employees.length];
      await prisma.leaveRequest.create({
        data: {
          tenantId, employeeId: emp.id, leaveTypeId: leaveType.id, leaveTypeCode: leaveType.code,
          startDate: new Date(2024, 4, (i % 25) + 1), endDate: new Date(2024, 4, (i % 25) + 3), workingDays: 2, status: "APPROVED", reason: "Dinlenme"
        }
      });
      await prisma.leaveBalance.create({
        data: { tenantId, employeeId: emp.id, leaveTypeCode: leaveType.code, entitledDays: 14, usedDays: 2, pendingDays: 0, year: 2024 }
      });
    }
    console.log(`${companySlug} icin İzinler tamam.`);

    // 5. Masraflar
    const expCats = ["Yemek", "Ulaşım", "Konaklama", "Eğitim", "Ofis Malzemesi"];
    for (let i = 1; i <= 40; i++) {
      const emp = employees[i % employees.length];
      await prisma.expense.create({
        data: {
          tenantId, employeeId: emp.id, title: `${expCats[i % expCats.length]} Harcaması`, amount: 1200 + (i * 150),
          category: expCats[i % expCats.length], status: i % 5 === 0 ? "PENDING" : "APPROVED", expenseDate: new Date(), currency: "TRY"
        }
      });
    }
    console.log(`${companySlug} icin Masraflar tamam.`);

    // 6. Varliklar ve Araclar
    for (let i = 1; i <= 20; i++) {
      const asset = await (prisma.asset as any).create({
        data: {
          tenantId, employeeId: i <= 15 ? employees[i].id : null,
          name: i % 2 === 0 ? `Ford Focus 2023` : `MacBook Pro M3`,
          category: i % 2 === 0 ? "VEHICLE" : "ELECTRONIC",
          status: i <= 15 ? "ASSIGNED" : "AVAILABLE",
          purchasePrice: i % 2 === 0 ? 1200000 : 85000,
          serialNumber: `SN-${companySlug}-${i}-${suffix}`,
          assignedAt: i <= 15 ? new Date() : null
        }
      });

      if (i % 2 === 0) {
        await (prisma as any).vehicleDetail.create({
          data: {
            assetId: asset.id, plate: `34 ${companySlug.slice(0,2).toUpperCase()} ${100 + i}_${suffix}`,
            primaryStatus: "IN_USE", riskLevel: i % 3 === 0 ? "MEDIUM" : "LOW",
            riskScore: i % 3 === 0 ? 45 : 15, annualCost: 45000,
            insuranceStatus: "ACTIVE", inspectionStatus: "ACTIVE",
            lastServiceDate: new Date(2024, 0, 1), nextServiceDate: new Date(2024, 11, 31),
            currentKm: 15000 + (i * 1000)
          }
        });
      }
    }
    console.log(`${companySlug} icin Varlıklar tamam.`);

    // 7. Performans
    for (let i = 0; i < 20; i++) {
      const emp = employees[i];
      await (prisma as any).performanceReview.create({
        data: {
          tenantId, employeeId: emp.id, period: "2024 Q1", status: "COMPLETED",
          overallScore: 75 + (i % 25), reviewerId: employees[0].id
        }
      });
      await prisma.performanceGoal.create({
        data: { tenantId, employeeId: emp.id, title: "Proje Teslimat Hızı", weight: 40, progress: 85, status: "ACTIVE" }
      });
    }
    console.log(`${companySlug} icin Performans tamam.`);

    // 8. Is Akislari
    const wfTpl = await prisma.workflowTemplate.create({
      data: { tenantId, name: "Personel Onboarding", type: "ONBOARDING" }
    });
    for (let i = 0; i < 15; i++) {
      await prisma.workflowInstance.create({
        data: { tenantId, employeeId: employees[i].id, workflowTemplateId: wfTpl.id, status: "IN_PROGRESS" }
      });
    }
    console.log(`${companySlug} icin İş Akışları tamam.`);

    // 9. Anketler
    const survey = await (prisma as any).survey.create({
      data: { tenantId, title: "2024 Çalışan Memnuniyet Anketi", status: "PUBLISHED", createdById: admin.id, endDate: new Date(2024, 11, 31) }
    });
    for (let i = 0; i < 25; i++) {
      await (prisma as any).surveyResponse.create({
        data: { surveyId: survey.id, employeeId: employees[i].id }
      });
    }
    console.log(`${companySlug} icin Anketler tamam.`);

    // 10. Ise Alim
    const posting = await prisma.jobPosting.create({
      data: { tenantId, title: "Kıdemli React Geliştirici", department: "Ar-Ge", status: "OPEN", description: "Deneyimli yazılım uzmanları aranıyor." }
    });
    for (let i = 1; i <= 15; i++) {
      await prisma.candidate.create({
        data: {
          tenantId, jobPostingId: posting.id,
          firstName: `Aday_${i}`, lastName: `Soyad_${i}`,
          email: `aday${i}@${companySlug.replace("-", "")}.com`, status: i % 3 === 0 ? "TECHNICAL_INTERVIEW" : "HR_SCREENING",
          phone: "0500000000"
        }
      });
    }
    console.log(`${companySlug} icin İşe Alım tamam.`);

    // 11. Fazla Mesai
    for (let i = 0; i < 20; i++) {
      await prisma.overtimePreApproval.create({
        data: {
          tenantId, employeeId: employees[i].id, requestedDate: new Date(),
          plannedStart: new Date(), plannedEnd: new Date(), plannedHours: 4,
          reason: "Sistem Bakımı", status: "APPROVED"
        }
      });
    }
    console.log(`${companySlug} icin Fazla Mesai tamam.`);

    // 12. Talepler
    const tkTpl = await prisma.ticketTemplate.create({
      data: { tenantId, name: "BT Destek Talebi", description: "Donanım/Yazılım", category: "IT" }
    });
    for (let i = 1; i <= 20; i++) {
      await prisma.ticket.create({
        data: { tenantId, templateId: tkTpl.id, requesterId: admin.id, subject: `Teknik Sorun #${i}`, status: i % 3 === 0 ? "RESOLVED" : "OPEN", priority: i % 2 === 0 ? "HIGH" : "MEDIUM" }
      });
    }
    console.log(`${companySlug} icin Destek Talepleri tamam.`);
  }

  console.log("Tum veriler basariyla guncellendi.");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
