const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.procedure.count();
  console.log('TOTAL PROCEDURES:', count);
  
  const procedures = await prisma.procedure.findMany({
    include: {
      category: true
    }
  });
  
  // Group by tenant
  const tenantGroups = {};
  procedures.forEach(p => {
    if (!tenantGroups[p.tenantId]) {
      tenantGroups[p.tenantId] = 0;
    }
    tenantGroups[p.tenantId]++;
  });
  
  console.log('PROCEDURES BY TENANT:', tenantGroups);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
