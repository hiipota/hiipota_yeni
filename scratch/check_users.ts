
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmome3lpy0000mww1hv24hi5u';
  const employees = await prisma.employee.findMany({
    where: { tenantId },
    include: { user: true }
  });
  console.log(`Found ${employees.length} employees for Tekno Park`);
  const withUser = employees.filter(e => e.userId).length;
  const withoutUser = employees.filter(e => !e.userId).length;
  console.log(`With User: ${withUser}, Without User: ${withoutUser}`);
  
  if (employees.length > 0) {
    const first = employees[0];
    console.log(`First employee: ${first.firstName} ${first.lastName}, User ID: ${first.userId}, User Role: ${first.user?.role}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
