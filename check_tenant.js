const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const tenants = await prisma.tenant.findMany();
  for (const t of tenants) {
    if (t.employeeFieldsConfig) {
      console.log('Tenant', t.id, 'config:', t.employeeFieldsConfig);
    }
  }
  await prisma.$disconnect();
}
check();
