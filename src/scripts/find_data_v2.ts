import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany({
    where: { name: { contains: 'Tekno Park' } }
  });
  
  if (tenants.length === 0) {
    console.log('Tekno Park not found');
    return;
  }

  const t = tenants[0];
  console.log(`TENANT_ID: ${t.id}`);

  const employees = await prisma.employee.findMany({
    where: { tenantId: t.id },
    take: 10
  });

  console.log('--- EMPLOYEES ---');
  employees.forEach(e => {
    console.log(`${e.id} | ${e.firstName} ${e.lastName} | ${e.email}`);
  });
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
