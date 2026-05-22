import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany({
    where: { name: { contains: 'Tekno Park' } }
  });
  console.log('--- TENANTS ---');
  console.log(JSON.stringify(tenants, null, 2));

  if (tenants.length > 0) {
    const employees = await prisma.employee.findMany({
      where: { tenantId: tenants[0].id },
      take: 10
    });
    console.log('--- EMPLOYEES ---');
    console.log(JSON.stringify(employees, null, 2));
  }
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
