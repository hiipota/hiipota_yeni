const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding multi-tenant data for Leave Management...');

  const companies = [
    { name: 'Global Lojistik', slug: 'global' },
    { name: 'Yazılım Dünyası', slug: 'yazilim' }
  ];

  const today = new Date();
  today.setHours(0,0,0,0);

  for (const c of companies) {
    const tenant = await prisma.tenant.upsert({
      where: { slug: c.slug },
      update: {},
      create: { name: c.name, slug: c.slug }
    });

    const lt = await prisma.leaveType.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: 'ANNUAL_PAID' } },
      update: {},
      create: { name: 'Yıllık Ücretli İzin', code: 'ANNUAL_PAID', color: '#10b981', tenantId: tenant.id }
    });

    for (let i = 1; i <= 10; i++) {
      const employee = await prisma.employee.upsert({
        where: { email: `emp${i}@${c.slug}.com` },
        update: {},
        create: {
          firstName: c.name.split(' ')[0],
          lastName: `Personel ${i}`,
          email: `emp${i}@${c.slug}.com`,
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
          entitledDays: 15 + i,
          usedDays: 0,
          pendingDays: 0,
          carriedOverDays: 0
        }
      });

      if (i % 3 === 0) {
        await prisma.leaveRequest.create({
          data: {
            tenantId: tenant.id,
            employeeId: employee.id,
            leaveTypeId: lt.id,
            leaveTypeCode: 'ANNUAL_PAID',
            startDate: today,
            endDate: new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000),
            workingDays: 1,
            status: 'APPROVED'
          }
        });
      } else if (i % 3 === 1) {
        const req = await prisma.leaveRequest.create({
          data: {
            tenantId: tenant.id,
            employeeId: employee.id,
            leaveTypeId: lt.id,
            leaveTypeCode: 'ANNUAL_PAID',
            startDate: new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000),
            endDate: new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000),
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
  }

  console.log('Multi-tenant seed completed.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
