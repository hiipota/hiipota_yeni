import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const usersCount = await prisma.user.count();
  const empsCount = await prisma.employee.count();
  const tenantsCount = await prisma.tenant.count();
  
  console.log('TOTAL USERS:', usersCount);
  console.log('TOTAL EMPLOYEES:', empsCount);
  console.log('TOTAL COMPANIES (Tenants):', tenantsCount);
}
main().finally(() => prisma.$disconnect());
