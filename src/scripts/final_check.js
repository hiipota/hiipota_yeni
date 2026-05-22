const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const tenants = await prisma.tenant.findMany();
  const employees = await prisma.employee.count();
  const requests = await prisma.leaveRequest.count();
  const balances = await prisma.leaveBalance.count();
  const approvals = await prisma.leaveApproval.count();

  console.log({
    tenants: tenants.map(t => t.slug),
    employees,
    requests,
    balances,
    approvals
  });

  const sampleRequest = await prisma.leaveRequest.findFirst();
  console.log('Sample Request:', sampleRequest);
  
  const today = new Date();
  today.setHours(0,0,0,0);
  console.log('Today for query:', today);
}

check().catch(console.error).finally(() => prisma.$disconnect());
