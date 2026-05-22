import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding comprehensive data for Ahmet Polat...");

  // 1. Find or create Tenant
  let tenant = await prisma.tenant.findFirst({ where: { slug: "ahmet-corp" } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        slug: "ahmet-corp",
        name: "Ahmet Polat Holding",
        isActive: true,
        settingsJson: JSON.stringify({ theme: "premium", industry: "Holding" }),
      },
    });
  }

  // 2. Create Departments & Positions
  const departments = ["Yönetim", "Teknoloji", "İnsan Kaynakları", "Finans", "Satış"];
  const positions = ["Genel Müdür", "Yazılım Mimarı", "İK Direktörü", "Finans Müdürü", "Satış Lideri"];

  // 3. Create 5 Main Employees & Users
  const employeeData = [
    { first: "Ahmet", last: "Polat", email: "ahmet.polat17@teknopark.com", title: "Genel Müdür", dept: "Yönetim", role: "COMPANY_ADMIN" },
    { first: "Mehmet", last: "Demir", email: "mehmet.demir@teknopark.com", title: "Yazılım Mimarı", dept: "Teknoloji", role: "EMPLOYEE" },
    { first: "Ayşe", last: "Yılmaz", email: "ayse.yilmaz@teknopark.com", title: "İK Direktörü", dept: "İnsan Kaynakları", role: "EMPLOYEE" },
    { first: "Fatma", last: "Kaya", email: "fatma.kaya@teknopark.com", title: "Finans Müdürü", dept: "Finans", role: "EMPLOYEE" },
    { first: "Ali", last: "Can", email: "ali.can@teknopark.com", title: "Satış Lideri", dept: "Satış", role: "EMPLOYEE" },
  ];

  const employees = [];
  const passwordHash = bcrypt.hashSync("password123", 10);

  for (const ed of employeeData) {
    // Create or Update Employee
    const emp = await prisma.employee.upsert({
      where: { email: ed.email },
      update: { tenantId: tenant.id, firstName: ed.first, lastName: ed.last, department: ed.dept, title: ed.title },
      create: {
        tenantId: tenant.id,
        firstName: ed.first,
        lastName: ed.last,
        email: ed.email,
        department: ed.dept,
        title: ed.title,
        employmentStatus: "ACTIVE",
        salary: Math.floor(Math.random() * 100000) + 50000,
        hireDate: new Date("2020-01-01"),
      },
    });
    employees.push(emp);

    // Create or Update User for login
    await prisma.user.upsert({
      where: { email: ed.email },
      update: { role: ed.role, tenantId: tenant.id, username: ed.email.split('@')[0], firstName: ed.first, lastName: ed.last },
      create: {
        email: ed.email,
        username: ed.email.split('@')[0],
        firstName: ed.first,
        lastName: ed.last,
        role: ed.role,
        tenantId: tenant.id,
        passwordHash: passwordHash,
      },
    });
  }

  const ahmet = employees[0];

  // 4. Leave Types
  const leaveTypes = [];
  const ltTemplates = [
    { name: "Yıllık İzin", code: "ANNUAL", color: "#10b981" },
    { name: "Hastalık İzni", code: "SICK", color: "#ef4444" },
    { name: "Mazeret İzni", code: "EXCUSE", color: "#f59e0b" },
    { name: "Doğum İzni", code: "MATERNITY", color: "#8b5cf6" },
    { name: "Eğitim İzni", code: "EDUCATION", color: "#3b82f6" },
  ];
  for (const lt of ltTemplates) {
    const res = await prisma.leaveType.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: lt.code } },
      update: { isActive: true },
      create: { tenantId: tenant.id, name: lt.name, code: lt.code, color: lt.color },
    });
    leaveTypes.push(res);
  }

  // 5. Data Generation Loop (5 entries for each module)
  const statuses = ["PENDING", "APPROVED", "REJECTED", "COMPLETED"];
  for (let i = 0; i < 5; i++) {
    const targetEmp = employees[i % employees.length];
    const statusIndex = i % statuses.length;
    const currentStatus = statuses[statusIndex];

    // Expenses
    await prisma.expense.create({
      data: {
        tenantId: tenant.id,
        employeeId: targetEmp.id,
        title: `Harcama #${i + 101} - ${targetEmp.firstName}`,
        amount: (i + 1) * 750,
        currency: "TRY",
        category: ["YEMEK", "ULASIM", "KONAKLAMA", "OFIS", "DIGER"][i % 5],
        status: currentStatus,
        createdAt: new Date(),
      },
    });

    // Assets
    await prisma.asset.create({
      data: {
        tenantId: tenant.id,
        employeeId: targetEmp.id,
        name: `Cihaz ${["MacBook Pro", "iPhone 15", "Dell Monitor", "iPad Air", "Logitech Set"][i]}`,
        serialNumber: `SN-HP-${1000 + i}`,
        category: "HARDWARE",
        status: i === 4 ? "MAINTENANCE" : "ASSIGNED",
      },
    });

    // Leave Requests
    await prisma.leaveRequest.create({
      data: {
        tenantId: tenant.id,
        employeeId: targetEmp.id,
        leaveTypeId: leaveTypes[i % leaveTypes.length].id,
        leaveTypeCode: leaveTypes[i % leaveTypes.length].code,
        startDate: new Date(Date.now() + (i + 1) * 86400000),
        endDate: new Date(Date.now() + (i + 2) * 86400000),
        workingDays: 1,
        status: currentStatus,
        reason: `Yıllık İzin Talebi Test - ${i + 1}`,
      },
    });

    // Overtime
    await prisma.overtimePreApproval.create({
      data: {
        tenantId: tenant.id,
        employeeId: targetEmp.id,
        requestedDate: new Date(),
        plannedStart: new Date(),
        plannedEnd: new Date(Date.now() + 7200000),
        plannedHours: 2.0,
        reason: "Sistem Bakım Çalışması",
        status: currentStatus,
      },
    });

    // Performance
    await prisma.performanceReview.create({
      data: {
        tenantId: tenant.id,
        employeeId: targetEmp.id,
        reviewerId: ahmet.id,
        period: "2024 H1",
        overallScore: 90 + i,
        status: "FINALIZED",
      },
    });

    // Bank Accounts
    await prisma.bankAccount.create({
      data: {
        tenantId: tenant.id,
        employeeId: targetEmp.id,
        bankName: "Garanti BBVA",
        accountName: "Maaş Hesabı",
        iban: `TR${Math.random().toString().slice(2, 26)}`,
        isPrimary: i === 0,
      },
    });

    // Corporate Cards
    await prisma.corporateCard.create({
      data: {
        tenantId: tenant.id,
        cardHolderName: `${targetEmp.firstName} ${targetEmp.lastName}`,
        cardNumberLast4: (1000 + i).toString(),
        cardProvider: ["VISA", "MASTERCARD", "AMEX"][i % 3],
        expiryDate: "12/28",
        cardType: "CREDIT",
        status: "ACTIVE",
      },
    });

    // Announcements
    await prisma.announcement.create({
      data: {
        tenantId: tenant.id,
        title: `Şirket Duyurusu #${i + 1}`,
        content: `Önemli bilgilendirme içeriği ${i + 1}...`,
        priority: i === 0 ? "HIGH" : "NORMAL",
        status: "PUBLISHED",
      },
    });

    // Activities
    await prisma.activity.create({
      data: {
        tenantId: tenant.id,
        type: "SYSTEM",
        content: `${targetEmp.firstName} sisteme yeni bir kayıt ekledi.`,
      },
    });
  }

  console.log("Comprehensive data for Ahmet Polat and team seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
