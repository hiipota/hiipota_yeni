const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding realistic leave test data...");

  // 1. Get or Create Teknopark Tenant
  let teknopark = await prisma.tenant.findUnique({ where: { slug: "teknopark" } });
  if (!teknopark) {
    teknopark = await prisma.tenant.create({
      data: {
        slug: "teknopark",
        name: "Teknopark A.Ş.",
        themeColor: "#0f172a",
        isActive: true,
      },
    });
  }

  // 2. Create Employees
  const employees = [
    {
      firstName: "Melis",
      lastName: "Yılmaz",
      email: "melis.yilmaz@teknopark.com.tr",
      department: "Yazılım Geliştirme",
      title: "Senior Full Stack Developer",
      hireDate: new Date("2022-01-15"),
      employmentStatus: "ACTIVE",
    },
    {
      firstName: "Can",
      lastName: "Öztürk",
      email: "can.ozturk@teknopark.com.tr",
      department: "Yazılım Geliştirme",
      title: "Frontend Developer",
      hireDate: new Date("2023-06-01"),
      employmentStatus: "ACTIVE",
    },
    {
      firstName: "Selin",
      lastName: "Demir",
      email: "selin.demir@teknopark.com.tr",
      department: "İnsan Kaynakları",
      title: "İK Müdürü",
      hireDate: new Date("2021-03-10"),
      employmentStatus: "ACTIVE",
    },
    {
      firstName: "Ahmet",
      lastName: "Kaya",
      email: "ahmet.kaya@teknopark.com.tr",
      department: "Yazılım Geliştirme",
      title: "CTO",
      hireDate: new Date("2020-05-20"),
      employmentStatus: "ACTIVE",
    },
  ];

  for (const empData of employees) {
    const emp = await prisma.employee.upsert({
      where: { email: empData.email },
      update: { ...empData, tenantId: teknopark.id },
      create: { ...empData, tenantId: teknopark.id },
    });

    // Create User for Melis and Selin
    if (emp.firstName === "Melis" || emp.firstName === "Selin") {
      await prisma.user.upsert({
        where: { username: emp.email },
        update: {
          firstName: emp.firstName,
          lastName: emp.lastName,
          email: emp.email,
          role: emp.firstName === "Selin" ? "HR_ADMIN" : "EMPLOYEE",
          tenantId: teknopark.id,
          isAlsoEmployee: true,
        },
        create: {
          username: emp.email,
          passwordHash: "dummy_hash",
          firstName: emp.firstName,
          lastName: emp.lastName,
          email: emp.email,
          role: emp.firstName === "Selin" ? "HR_ADMIN" : "EMPLOYEE",
          tenantId: teknopark.id,
          isAlsoEmployee: true,
        },
      });

      // Update employee with userId
      const user = await prisma.user.findUnique({ where: { username: emp.email } });
      await prisma.employee.update({
        where: { id: emp.id },
        data: { userId: user.id }
      });
    }
  }

  // 3. Set Managers
  const cto = await prisma.employee.findFirst({ where: { title: "CTO", tenantId: teknopark.id } });
  const hrManager = await prisma.employee.findFirst({ where: { title: "İK Müdürü", tenantId: teknopark.id } });
  
  await prisma.employee.updateMany({
    where: { department: "Yazılım Geliştirme", NOT: { title: "CTO" }, tenantId: teknopark.id },
    data: { leaveApprover1Id: cto.id, reportingManagerId: cto.id }
  });

  // 4. Create Leave Balances
  const currentYear = new Date().getFullYear();
  const allEmps = await prisma.employee.findMany({ where: { tenantId: teknopark.id } });
  
  for (const emp of allEmps) {
    await prisma.leaveBalance.upsert({
      where: {
        tenantId_employeeId_leaveTypeCode_year: {
          tenantId: teknopark.id,
          employeeId: emp.id,
          leaveTypeCode: "ANNUAL_PAID",
          year: currentYear
        }
      },
      update: { entitledDays: 14, carriedOverDays: 2 },
      create: {
        tenantId: teknopark.id,
        employeeId: emp.id,
        leaveTypeCode: "ANNUAL_PAID",
        year: currentYear,
        entitledDays: 14,
        carriedOverDays: 2
      }
    });
  }

  // 5. Create some Leave Requests
  const melis = await prisma.employee.findFirst({ where: { firstName: "Melis", tenantId: teknopark.id } });
  if (melis) {
    await prisma.leaveRequest.create({
      data: {
        tenantId: teknopark.id,
        employeeId: melis.id,
        leaveTypeId: (await prisma.leaveType.findFirst({ where: { code: "ANNUAL_PAID", tenantId: teknopark.id } }))?.id || "cl-annual-id",
        leaveTypeCode: "ANNUAL_PAID",
        startDate: new Date("2026-06-01"),
        endDate: new Date("2026-06-05"),
        workingDays: 5,
        status: "PENDING",
        reason: "Yaz tatili planı",
        approvals: {
          create: [
            { tenantId: teknopark.id, approverId: cto.id, approverOrder: 1, status: "PENDING" },
            { tenantId: teknopark.id, approverId: hrManager.id, approverOrder: 2, status: "PENDING" }
          ]
        }
      }
    });
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
