import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("Realistic Leave Data Generation Started...");

  // 1. Tenants
  const teknopark = await prisma.tenant.upsert({
    where: { slug: 'teknopark' },
    update: {},
    create: {
      name: 'Teknopark Yazılım ve Ar-Ge A.Ş.',
      slug: 'teknopark',
      activeModules: JSON.stringify(['leave', 'employees'])
    }
  });

  const globalLojistik = await prisma.tenant.upsert({
    where: { slug: 'global-lojistik' },
    update: {},
    create: {
      name: 'Global Lojistik Çözümleri Ltd.',
      slug: 'global-lojistik',
      activeModules: JSON.stringify(['leave', 'employees'])
    }
  });

  // 2. Leave Types
  const leaveTypes = [];
  for (const t of [teknopark, globalLojistik]) {
    const lt = await prisma.leaveType.upsert({
      where: { tenantId_code: { tenantId: t.id, code: 'ANNUAL_PAID' } },
      update: {},
      create: {
        tenantId: t.id,
        name: 'Yıllık Ücretli İzin',
        code: 'ANNUAL_PAID',
        isActive: true
      }
    });
    leaveTypes.push(lt);
  }

  // 3. Employees
  // Teknopark Employees (Admin + 10 employees)
  const teknoEmployees = [];
  const names = [
    {f: "Can", l: "Yılmaz"}, {f: "Selin", l: "Kaya"}, {f: "Mert", l: "Demir"},
    {f: "Derya", l: "Öztürk"}, {f: "Burak", l: "Arslan"}, {f: "Zeynep", l: "Şahin"},
    {f: "Emre", l: "Çelik"}, {f: "Aslı", l: "Güneş"}, {f: "Deniz", l: "Yıldız"},
    {f: "Gökhan", l: "Bulut"}
  ];

  for (let i = 0; i < names.length; i++) {
    const email = `emp${i}@teknopark.com`;
    const emp = await prisma.employee.upsert({
      where: { email },
      update: {},
      create: {
        tenantId: teknopark.id,
        firstName: names[i].f,
        lastName: names[i].l,
        email,
        department: 'Yazılım',
        title: 'Yazılım Uzmanı',
        hireDate: new Date('2023-01-01'),
        employmentStatus: 'ACTIVE'
      }
    });
    teknoEmployees.push(emp);
    
    // Balance
    await prisma.leaveBalance.upsert({
       where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: teknopark.id, employeeId: emp.id, leaveTypeCode: 'ANNUAL_PAID', year: 2026 } },
       update: {},
       create: {
         tenantId: teknopark.id,
         employeeId: emp.id,
         leaveTypeCode: 'ANNUAL_PAID',
         year: 2026,
         entitledDays: 14,
         usedDays: 0,
         pendingDays: 0,
         carriedOverDays: 5
       }
    });
  }

  // Global Lojistik Employees (5 employees)
  const globalEmployees = [];
  const gNames = [
    {f: "Ahmet", l: "Lojistik"}, {f: "Fatma", l: "Taşıma"}, {f: "Mehmet", l: "Depo"},
    {f: "Ayşe", l: "Gümrük"}, {f: "Ali", l: "Nakliye"}
  ];

  for (let i = 0; i < gNames.length; i++) {
    const email = `emp${i}@globallojistik.com`;
    const emp = await prisma.employee.upsert({
      where: { email },
      update: {},
      create: {
        tenantId: globalLojistik.id,
        firstName: gNames[i].f,
        lastName: gNames[i].l,
        email,
        department: 'Operasyon',
        title: 'Operasyon Sorumlusu',
        hireDate: new Date('2024-05-15'),
        employmentStatus: 'ACTIVE'
      }
    });
    globalEmployees.push(emp);

    await prisma.leaveBalance.upsert({
       where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: globalLojistik.id, employeeId: emp.id, leaveTypeCode: 'ANNUAL_PAID', year: 2026 } },
       update: {},
       create: {
         tenantId: globalLojistik.id,
         employeeId: emp.id,
         leaveTypeCode: 'ANNUAL_PAID',
         year: 2026,
         entitledDays: 14,
         usedDays: 0,
         pendingDays: 0,
         carriedOverDays: 0
       }
    });
  }

  // 4. Leave Requests (30 total)
  // Teknopark: 25 requests
  const statuses = ['APPROVED', 'PENDING', 'APPROVED', 'APPROVED', 'REJECTED'];
  const today = new Date(2026, 4, 10); // 2026-05-10

  for (let i = 0; i < 25; i++) {
    const emp = teknoEmployees[i % teknoEmployees.length];
    let startDate, endDate, status;
    
    if (i === 0) {
      // One active today for Teknopark
      startDate = new Date(2026, 4, 8);
      endDate = new Date(2026, 4, 15);
      status = 'APPROVED';
    } else {
      const month = 3 + Math.floor(Math.random() * 9);
      const day = 1 + Math.floor(Math.random() * 25);
      const duration = 1 + Math.floor(Math.random() * 10);
      startDate = new Date(2026, month - 1, day);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + duration);
      status = statuses[Math.floor(Math.random() * statuses.length)];
    }

    const request = await prisma.leaveRequest.create({
      data: {
        tenantId: teknopark.id,
        employeeId: emp.id,
        leaveTypeId: leaveTypes[0].id,
        leaveTypeCode: 'ANNUAL_PAID',
        startDate,
        endDate,
        workingDays: 5,
        status,
        reason: "Yıllık dinlenme izni",
        createdAt: new Date(startDate.getTime() - 15 * 24 * 60 * 60 * 1000)
      }
    });

    if (status === 'PENDING') {
       // Create Approval record
       await prisma.leaveApproval.create({
         data: {
           tenantId: teknopark.id,
           leaveRequestId: request.id,
           approverId: teknoEmployees[(i + 1) % teknoEmployees.length].id,
           approverOrder: 1,
           status: 'PENDING'
         }
       });
    }
  }

  // Global Lojistik: 5 requests
  for (let i = 0; i < 5; i++) {
    const emp = globalEmployees[i % globalEmployees.length];
    let startDate, endDate, status;

    if (i === 0) {
      // One active today for Global
      startDate = new Date(2026, 4, 9);
      endDate = new Date(2026, 4, 12);
      status = 'APPROVED';
    } else {
      const month = 6 + Math.floor(Math.random() * 6);
      const day = 1 + Math.floor(Math.random() * 25);
      startDate = new Date(2026, month - 1, day);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 5);
      status = 'PENDING';
    }

    const request = await prisma.leaveRequest.create({
      data: {
        tenantId: globalLojistik.id,
        employeeId: emp.id,
        leaveTypeId: leaveTypes[1].id,
        leaveTypeCode: 'ANNUAL_PAID',
        startDate,
        endDate,
        workingDays: 5,
        status,
        reason: "İzin talebi",
        createdAt: new Date(2026, 2, 10)
      }
    });

    if (status === 'PENDING') {
      await prisma.leaveApproval.create({
        data: {
          tenantId: globalLojistik.id,
          leaveRequestId: request.id,
          approverId: globalEmployees[(i + 1) % globalEmployees.length].id,
          approverOrder: 1,
          status: 'PENDING'
        }
      });
    }
  }

  console.log("Successfully generated 30 leave requests and approvals for 2 companies.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
