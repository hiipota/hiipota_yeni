import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding comprehensive data for Leave Management...');

  // 1. Create or Find Tenants
  const companies = [
    { name: 'TeknoPark A.Ş.', slug: 'teknopark' },
    { name: 'Global Lojistik', slug: 'global-lojistik' },
    { name: 'Yazılım Dünyası', slug: 'yazilim-dunyasi' },
    { name: 'Finans Plus', slug: 'finans-plus' },
    { name: 'Üretim Fabrikası', slug: 'uretim-fabrikasi' }
  ];

  const createdTenants = [];
  for (const c of companies) {
    const t = await prisma.tenant.upsert({
      where: { slug: c.slug },
      update: {},
      create: { name: c.name, slug: c.slug }
    });
    createdTenants.push(t);
  }

  // 2. Ensure Leave Types exist for each tenant
  const leaveTypes = [
    { name: 'Yıllık Ücretli İzin', code: 'ANNUAL_PAID', color: '#4f46e5' },
    { name: 'Hastalık İzni', code: 'SICK_LEAVE', color: '#ef4444' },
    { name: 'Mazeret İzni', code: 'EXCUSE_LEAVE', color: '#f59e0b' }
  ];

  for (const t of createdTenants) {
    for (const lt of leaveTypes) {
      await prisma.leaveType.upsert({
        where: { tenantId_code: { tenantId: t.id, code: lt.code } },
        update: {},
        create: { ...lt, tenantId: t.id }
      });
    }
  }

  // 3. Create Employees and Balances
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const year = today.getFullYear();

  for (const t of createdTenants) {
    console.log(`Creating employees and leaves for ${t.name}...`);
    
    // Get leave types for this tenant
    const tLeaveTypes = await prisma.leaveType.findMany({ where: { tenantId: t.id } });
    const annualPaid = tLeaveTypes.find(lt => lt.code === 'ANNUAL_PAID');
    const sickLeave = tLeaveTypes.find(lt => lt.code === 'SICK_LEAVE');

    if (!annualPaid || !sickLeave) continue;

    for (let i = 1; i <= 15; i++) {
      const email = `emp${i}@${t.slug}.com`;
      const employee = await prisma.employee.upsert({
        where: { email_tenantId: { email, tenantId: t.id } },
        update: {},
        create: {
          firstName: `${t.name.split(' ')[0]}`,
          lastName: `Personel ${i}`,
          email,
          tenantId: t.id,
          department: i % 3 === 0 ? 'Yazılım' : (i % 3 === 1 ? 'İK' : 'Satış'),
          employmentStatus: 'ACTIVE',
          hireDate: new Date(2023, 0, 1),
          title: 'Uzman'
        }
      });

      // Create Balance
      await prisma.leaveBalance.upsert({
        where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: t.id, employeeId: employee.id, leaveTypeCode: 'ANNUAL_PAID', year } },
        update: { entitledDays: 15 + (i % 10) },
        create: {
          tenantId: t.id,
          employeeId: employee.id,
          leaveTypeCode: 'ANNUAL_PAID',
          year,
          entitledDays: 15 + (i % 10),
          usedDays: 0,
          pendingDays: 0,
          carriedOverDays: i % 5 === 0 ? 5 : 0
        }
      });

      // Create a mix of requests
      if (i % 4 === 0) {
        // Today's leave (Approved)
        await prisma.leaveRequest.create({
          data: {
            tenantId: t.id,
            employeeId: employee.id,
            leaveTypeId: annualPaid.id,
            leaveTypeCode: 'ANNUAL_PAID',
            startDate: new Date(today),
            endDate: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
            workingDays: 3,
            status: 'APPROVED',
            reason: 'Dinlenme'
          }
        });
      } else if (i % 4 === 1) {
        // Pending leave
        const req = await prisma.leaveRequest.create({
          data: {
            tenantId: t.id,
            employeeId: employee.id,
            leaveTypeId: annualPaid.id,
            leaveTypeCode: 'ANNUAL_PAID',
            startDate: new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000),
            endDate: new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000),
            workingDays: 5,
            status: 'PENDING',
            reason: 'Önemli işlerim var'
          }
        });
        // Create Approval record
        await prisma.leaveApproval.create({
          data: {
            tenantId: t.id,
            leaveRequestId: req.id,
            approverId: employee.id, 
            approverOrder: 1,
            status: 'PENDING'
          }
        });
      } else if (i % 4 === 2) {
        // Rejected leave
        await prisma.leaveRequest.create({
          data: {
            tenantId: t.id,
            employeeId: employee.id,
            leaveTypeId: sickLeave.id,
            leaveTypeCode: 'SICK_LEAVE',
            startDate: new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000),
            endDate: new Date(today.getTime() - 8 * 24 * 60 * 60 * 1000),
            workingDays: 2,
            status: 'REJECTED',
            reason: 'Halsizlik',
            rejectionReason: 'Yoğun iş programı nedeniyle reddedildi.'
          }
        });
      }
    }
  }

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
