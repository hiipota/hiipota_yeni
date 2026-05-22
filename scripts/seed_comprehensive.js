import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const TURKISH_NAMES = [
  { first: "Ahmet", last: "Yılmaz" }, { first: "Mehmet", last: "Kaya" }, { first: "Ayşe", last: "Demir" },
  { first: "Fatma", last: "Şahin" }, { first: "Mustafa", last: "Çelik" }, { first: "Emine", last: "Yıldız" },
  { first: "Ali", last: "Yıldırım" }, { first: "Hüseyin", last: "Öztürk" }, { first: "Zeynep", last: "Aydın" },
  { first: "Murat", last: "Özdemir" }, { first: "Elif", last: "Arslan" }, { first: "İbrahim", last: "Doğan" },
  { first: "Canan", last: "Kılıç" }, { first: "Hakan", last: "Aslan" }, { first: "Sibel", last: "Çetin" },
  { first: "Gökhan", last: "Kara" }, { first: "Merve", last: "Koç" }, { first: "Burak", last: "Kurt" },
  { first: "Selin", last: "Özcan" }, { first: "Onur", last: "Turan" }, { first: "Ebru", last: "Güler" },
  { first: "Serkan", last: "Avcı" }, { first: "Deniz", last: "Aksoy" }, { first: "Ömer", last: "Polat" },
  { first: "Gamze", last: "Yaman" }, { first: "Eren", last: "Kuş" }, { first: "Buse", last: "Gül" },
  { first: "Cem", last: "Şen" }, { first: "Derya", last: "Uçar" }, { first: "Fatih", last: "Tekin" }
];

const TITLES = [
  "Yazılım Geliştirici", "Kıdemli Yazılım Geliştirici", "Proje Yöneticisi", "İK Uzmanı",
  "Finans Analisti", "Satış Temsilcisi", "Pazarlama Uzmanı", "Sistem Yöneticisi",
  "Ürün Sahibi", "İş Analisti", "Muhasebe Sorumlusu", "Operasyon Uzmanı"
];

const DEPARTMENTS = ["Teknoloji", "İnsan Kaynakları", "Finans", "Satış", "Pazarlama", "Operasyon"];

const COMPANIES = [
  { name: "Aras Teknoloji ve Yazılım", slug: "aras-tek", color: "#3b82f6" },
  { name: "Yıldız Lojistik Hizmetleri", slug: "yildiz-loj", color: "#10b981" },
  { name: "Kuzey İnşaat Gayrimenkul", slug: "kuzey-ins", color: "#f59e0b" },
  { name: "Doğa Enerji Sistemleri", slug: "doga-enerji", color: "#8b5cf6" },
  { name: "Birlik Gıda Dağıtım", slug: "birlik-gida", color: "#ef4444" }
];

async function main() {
  console.log("🚀 Kapsamlı gerçekçi test verisi oluşturma işlemi başlıyor...");
  const passwordHash = bcrypt.hashSync("Hiipota123!", 10);

  // Cleanup existing data for these specific companies to avoid duplicates
  const slugs = COMPANIES.map(c => c.slug);
  const existingTenants = await prisma.tenant.findMany({ where: { slug: { in: slugs } } });
  const tenantIds = existingTenants.map(t => t.id);

  if (tenantIds.length > 0) {
    console.log("🧹 Eski veriler temizleniyor...");
    await prisma.ticketFieldValue.deleteMany({ where: { ticket: { tenantId: { in: tenantIds } } } });
    await prisma.ticketMessage.deleteMany({ where: { ticket: { tenantId: { in: tenantIds } } } });
    await prisma.ticketStatusHistory.deleteMany({ where: { ticket: { tenantId: { in: tenantIds } } } });
    await prisma.ticket.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.ticketTemplateField.deleteMany({ where: { template: { tenantId: { in: tenantIds } } } });
    await prisma.ticketTemplate.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.leaveRequest.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.expense.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.asset.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.announcement.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.overtimePreApproval.deleteMany({ where: { tenantId: { in: tenantIds } } });
    await prisma.department.deleteMany({ where: { tenantId: { in: tenantIds } } });
  }

  for (const company of COMPANIES) {
    console.log(`\n🏢 Şirket oluşturuluyor: ${company.name}`);
    
    // 1. Tenant
    const tenant = await prisma.tenant.upsert({
      where: { slug: company.slug },
      update: { name: company.name, themeColor: company.color, isActive: true },
      create: {
        slug: company.slug,
        name: company.name,
        themeColor: company.color,
        isActive: true,
        settingsJson: JSON.stringify({ industry: "Technology", locale: "tr" }),
        activeModules: JSON.stringify(["LEAVE", "EXPENSE", "ASSET", "TICKET", "PERFORMANCE", "OVERTIME"])
      }
    });

    // 2. Departments
    for (const dName of DEPARTMENTS) {
      await prisma.department.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name: dName } },
        update: {},
        create: { tenantId: tenant.id, name: dName, code: dName.substring(0, 3).toUpperCase() }
      });
    }

    // 3. Leave Types
    const leaveTypes = [];
    const ltTemplates = [
      { name: "Yıllık İzin", code: "ANNUAL", color: "#10b981" },
      { name: "Hastalık İzni", code: "SICK", color: "#ef4444" },
      { name: "Mazeret İzni", code: "EXCUSE", color: "#f59e0b" },
      { name: "Eğitim İzni", code: "EDUCATION", color: "#3b82f6" }
    ];
    for (const lt of ltTemplates) {
      const res = await prisma.leaveType.upsert({
        where: { tenantId_code: { tenantId: tenant.id, code: lt.code } },
        update: { isActive: true },
        create: { tenantId: tenant.id, name: lt.name, code: lt.code, color: lt.color, isActive: true }
      });
      leaveTypes.push(res);
    }

    // 4. Employees
    const employeeCount = Math.floor(Math.random() * (30 - 10 + 1)) + 10;
    console.log(`👥 ${employeeCount} çalışan oluşturuluyor...`);
    
    const employees = [];
    for (let i = 0; i < employeeCount; i++) {
      const nameData = TURKISH_NAMES[i % TURKISH_NAMES.length];
      const email = `${nameData.first.toLowerCase()}.${nameData.last.toLowerCase()}${i}@${company.slug}.com`;
      const role = i === 0 ? "COMPANY_ADMIN" : "EMPLOYEE";
      
      const emp = await prisma.employee.upsert({
        where: { email },
        update: { tenantId: tenant.id },
        create: {
          tenantId: tenant.id,
          firstName: nameData.first,
          lastName: nameData.last,
          email,
          phone: `0555${Math.floor(1000000 + Math.random() * 9000000)}`,
          nationalId: `${Math.floor(10000000000 + Math.random() * 90000000000)}`,
          department: DEPARTMENTS[i % DEPARTMENTS.length],
          title: i === 0 ? "Genel Müdür" : TITLES[i % TITLES.length],
          employmentStatus: "ACTIVE",
          salary: 40000 + (Math.random() * 60000),
          hireDate: new Date(2022, 0, 1),
          iban: `TR${Math.floor(10000000000000000000000000 + Math.random() * 90000000000000000000000000)}`
        }
      });
      
      const user = await prisma.user.upsert({
        where: { email },
        update: { role, tenantId: tenant.id, firstName: nameData.first, lastName: nameData.last },
        create: {
          email,
          username: email, // Use full email to ensure global uniqueness
          firstName: nameData.first,
          lastName: nameData.last,
          role,
          tenantId: tenant.id,
          passwordHash,
          isAlsoEmployee: true
        }
      });
      
      await prisma.employee.update({ where: { id: emp.id }, data: { userId: user.id } });
      employees.push({ ...emp, userId: user.id });
    }

    // Assign Managers
    const admin = employees[0];
    for (let i = 1; i < employees.length; i++) {
      await prisma.employee.update({
        where: { id: employees[i].id },
        data: { 
          firstManagerId: admin.id, 
          reportingManagerId: admin.id,
          leaveApprover1Id: admin.id 
        }
      });
    }

    // 5. Module Data
    console.log(`📝 Modül verileri oluşturuluyor...`);
    const statuses = ["PENDING", "APPROVED", "REJECTED"];
    
    // Ticket Template
    const ticketTemplate = await prisma.ticketTemplate.create({
      data: {
        tenantId: tenant.id,
        name: "Genel Destek Talebi",
        description: "Standart destek ve istek talepleri şablonu.",
        category: "OTHER",
        isActive: true
      }
    });

    // Tickets
    const ticketSubjects = ["Yeni Bilgisayar Talebi", "Maaş Bordrosu", "Yazılım Lisans", "Ofis Malzemesi", "İnternet Sorunu"];
    for (let i = 0; i < 40; i++) {
      const req = employees[Math.floor(Math.random() * employees.length)];
      const stat = statuses[Math.floor(Math.random() * statuses.length)];
      await prisma.ticket.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          template: { connect: { id: ticketTemplate.id } },
          requester: { connect: { id: req.userId } },
          approver: { connect: { id: admin.userId } },
          subject: ticketSubjects[i % ticketSubjects.length] + ` (Ref: ${i + 100})`,
          description: `Test talebi içeriği. No: ${i}`,
          status: stat === "PENDING" ? "OPEN" : (stat === "APPROVED" ? "RESOLVED" : "CLOSED"),
          approvalStatus: stat,
          priority: "MEDIUM"
        }
      });
    }

    // Leave Requests
    for (let i = 0; i < 25; i++) {
      const req = employees[Math.floor(Math.random() * employees.length)];
      const lt = leaveTypes[i % leaveTypes.length];
      await prisma.leaveRequest.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          employee: { connect: { id: req.id } },
          leaveType: { connect: { id: lt.id } },
          leaveTypeCode: lt.code,
          startDate: new Date(),
          endDate: new Date(Date.now() + 86400000),
          workingDays: 1,
          status: statuses[i % 3],
          reason: "Test izni"
        }
      });
    }

    // Expenses
    for (let i = 0; i < 20; i++) {
      const req = employees[Math.floor(Math.random() * employees.length)];
      await prisma.expense.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          employee: { connect: { id: req.id } },
          title: "Test Harcaması " + i,
          amount: 100 + (i * 50),
          category: "FOOD",
          status: statuses[i % 3]
        }
      });
    }

    // Assets
    for (let i = 0; i < 15; i++) {
      const req = employees[Math.floor(Math.random() * employees.length)];
      await prisma.asset.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          employee: { connect: { id: req.id } },
          name: "Test Cihazı " + i,
          category: "HARDWARE",
          status: "ASSIGNED"
        }
      });
    }

    // Announcements
    for (let i = 0; i < 5; i++) {
      await prisma.announcement.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          title: "Duyuru " + i,
          content: "Duyuru içeriği test",
          status: "PUBLISHED"
        }
      });
    }

    // Overtime
    for (let i = 0; i < 10; i++) {
      const req = employees[Math.floor(Math.random() * employees.length)];
      await prisma.overtimePreApproval.create({
        data: {
          tenant: { connect: { id: tenant.id } },
          employee: { connect: { id: req.id } },
          requestedDate: new Date(),
          plannedStart: new Date(),
          plannedEnd: new Date(Date.now() + 3600000),
          plannedHours: 1,
          reason: "Test mesai",
          status: statuses[i % 3]
        }
      });
    }
  }

  console.log("\n✅ Tüm veriler başarıyla oluşturuldu!");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
