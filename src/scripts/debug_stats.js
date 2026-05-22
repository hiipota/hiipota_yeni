const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugStats() {
  const today = new Date();
  today.setHours(0,0,0,0);
  
  const pendingApprovals = await prisma.leaveApproval.count({ where: { status: 'PENDING' } });
  const onLeaveToday = await prisma.leaveRequest.count({ 
    where: { status: 'APPROVED', startDate: { lte: today }, endDate: { gte: today } } 
  });
  const maxBalance = await prisma.leaveBalance.findFirst({
    where: { leaveTypeCode: 'ANNUAL_PAID', year: 2026 },
    orderBy: { entitledDays: 'desc' }
  });

  console.log('--- DB STATS DEBUG ---');
  console.log('Pending Approvals:', pendingApprovals);
  console.log('On Leave Today:', onLeaveToday);
  console.log('Max Balance:', maxBalance ? maxBalance.entitledDays : 'None');
}

debugStats().catch(console.error).finally(() => prisma.$disconnect());
