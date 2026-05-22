const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkPending() {
  const pending = await prisma.leaveApproval.count({
    where: { status: 'PENDING' }
  });
  console.log('TOTAL PENDING APPROVALS:', pending);
  
  const sample = await prisma.leaveApproval.findFirst({ where: { status: 'PENDING' } });
  console.log('SAMPLE PENDING:', sample);
}

checkPending().catch(console.error).finally(() => prisma.$disconnect());
