const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding minimal data for Leave Management...');

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'teknopark' },
    update: {},
    create: { name: 'TeknoPark A.Ş.', slug: 'teknopark' }
  });

  const lt = await prisma.leaveType.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: 'ANNUAL_PAID' } },
    update: {},
    create: { name: 'Yıllık Ücretli İzin', code: 'ANNUAL_PAID', color: '#4f46e5', tenantId: tenant.id }
  });

  const today = new Date();
  today.setHours(0,0,0,0);

  for (let i = 1; i <= 20; i++) {
    const employee = await prisma.employee.upsert({
      where: { email: `emp${i}@teknopark.com` },
      update: {},
      create: {
        firstName: 'Personel',
        lastName: i.toString(),
        email: `emp${i}@teknopark.com`,
        tenantId: tenant.id,
        employmentStatus: 'ACTIVE'
      }
    });

    await prisma.leaveBalance.upsert({
      where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: tenant.id, employeeId: employee.id, leaveTypeCode: 'ANNUAL_PAID', year: 2026 } },
      update: {},
      create: {
        tenantId: tenant.id,
        employeeId: employee.id,
        leaveTypeCode: 'ANNUAL_PAID',
        year: 2026,
        entitledDays: 20,
        usedDays: 0,
        pendingDays: 0,
        carriedOverDays: 0
      }
    });

    if (i <= 5) {
      await prisma.leaveRequest.create({
        data: {
          tenantId: tenant.id,
          employeeId: employee.id,
          leaveTypeId: lt.id,
          leaveTypeCode: 'ANNUAL_PAID',
          startDate: today,
          endDate: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000),
          workingDays: 2,
          status: 'APPROVED'
        }
      });
    } else if (i <= 10) {
      const req = await prisma.leaveRequest.create({
        data: {
          tenantId: tenant.id,
          employeeId: employee.id,
          leaveTypeId: lt.id,
          leaveTypeCode: 'ANNUAL_PAID',
          startDate: new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000),
          endDate: new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000),
          workingDays: 5,
          status: 'PENDING'
        }
      });
      await prisma.leaveApproval.create({
        data: {
          tenantId: tenant.id,
          leaveRequestId: req.id,
          approverId: employee.id,
          approverOrder: 1,
          status: 'PENDING'
        }
      });
    }
  }

  console.log('Seed completed.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
