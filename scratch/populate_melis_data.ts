
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const melisEmail = 'melis.yilmaz@teknopark.com';
  
  // 1. Get Melis
  const melisEmp = await prisma.employee.findFirst({ where: { email: melisEmail } });
  const melisUser = await prisma.user.findFirst({ where: { email: melisEmail } });
  
  if (!melisEmp || !melisUser) {
    console.error("Melis not found!");
    return;
  }

  const tenantId = melisEmp.tenantId;

  // Update User names
  await prisma.user.update({
    where: { id: melisUser.id },
    data: { firstName: 'Melis', lastName: 'Yılmaz' }
  });

  console.log("Updated Melis User names.");

  // 2. Leaves (20 entries)
  const leaveTypes = await prisma.leaveType.findMany({ where: { tenantId } });
  if (leaveTypes.length > 0) {
    for (let i = 0; i < 20; i++) {
      await prisma.leaveRequest.create({
        data: {
          tenantId,
          employeeId: melisEmp.id,
          leaveTypeId: leaveTypes[i % leaveTypes.length].id,
          leaveTypeCode: leaveTypes[i % leaveTypes.length].code,
          startDate: new Date(2025, 0, 1 + i),
          endDate: new Date(2025, 0, 2 + i),
          workingDays: 1,
          status: i % 3 === 0 ? 'APPROVED' : (i % 3 === 1 ? 'PENDING' : 'REJECTED'),
          reason: `Yıllık izin talebi ${i + 1}`,
        }
      });
    }
    console.log("Created 20 leaves.");
  }

  // 3. Expenses (20 entries)
  for (let i = 0; i < 20; i++) {
    await prisma.expense.create({
      data: {
        tenantId,
        employeeId: melisEmp.id,
        title: `Harcama ${i + 1}`,
        amount: 100 + (i * 50),
        currency: 'TRY',
        category: i % 2 === 0 ? 'Yemek' : 'Ulaşım',
        status: i % 3 === 0 ? 'APPROVED' : (i % 3 === 1 ? 'PENDING' : 'REJECTED'),
        createdAt: new Date(2026, 3, 1 + i),
      }
    });
  }
  console.log("Created 20 expenses.");

  // 4. Assets (20 entries)
  for (let i = 0; i < 20; i++) {
    await prisma.asset.create({
      data: {
        tenantId,
        employeeId: melisEmp.id,
        name: `Ekipman ${i + 1}`,
        category: i % 2 === 0 ? 'Donanım' : 'Yazılım',
        serialNumber: `SN-MELIS-${i + 1}`,
        status: 'ASSIGNED',
        assignedAt: new Date(2024, i % 12, 1),
      }
    });
  }
  console.log("Created 20 assets.");

  // 5. Performance Reviews (20 entries)
  const reviewer = await prisma.employee.findFirst({ where: { tenantId, id: { not: melisEmp.id } } });
  if (reviewer) {
    for (let i = 0; i < 20; i++) {
      await prisma.performanceReview.create({
        data: {
          tenantId,
          employeeId: melisEmp.id,
          reviewerId: reviewer.id,
          period: `202${Math.floor(i / 4) + 1}-Q${(i % 4) + 1}`,
          overallScore: 3 + (Math.random() * 2),
          competencyScore: 4,
          goalScore: 4,
          status: 'FINALIZED',
          feedback: `Harika performans ${i + 1}`,
        }
      });
    }
    console.log("Created 20 performance reviews.");
  }

  // 6. Tickets (20 entries)
  const itTemplate = await prisma.ticketTemplate.findFirst({ where: { tenantId } });
  if (itTemplate) {
    for (let i = 0; i < 20; i++) {
      await prisma.ticket.create({
        data: {
          tenantId,
          templateId: itTemplate.id,
          requesterId: melisUser.id,
          subject: `Teknik Destek Talebi ${i + 1}`,
          description: `Sorun açıklaması ${i + 1}`,
          priority: i % 3 === 0 ? 'HIGH' : 'MEDIUM',
          status: i % 2 === 0 ? 'RESOLVED' : 'OPEN',
          createdAt: new Date(2026, 3, 1 + i),
        }
      });
    }
    console.log("Created 20 tickets.");
  }

  // 7. Workflows (20 entries)
  const wfTemplate = await prisma.workflowTemplate.findFirst();
  if (wfTemplate) {
    for (let i = 0; i < 20; i++) {
      await prisma.workflowInstance.create({
        data: {
          tenantId,
          employeeId: melisEmp.id,
          workflowTemplateId: wfTemplate.id,
          status: i % 2 === 0 ? 'COMPLETED' : 'IN_PROGRESS',
          createdAt: new Date(2026, 2, 1 + i),
        }
      });
    }
    console.log("Created 20 workflow instances.");
  }

  // 8. Activities (20 entries)
  for (let i = 0; i < 20; i++) {
    await prisma.activity.create({
      data: {
        tenantId,
        userId: melisUser.id,
        type: 'ACTION',
        content: `Melis bir işlem gerçekleştirdi: ${i + 1}`,
        createdAt: new Date(2026, 3, 30, 0, i),
      }
    });
  }
  console.log("Created 20 activities.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
