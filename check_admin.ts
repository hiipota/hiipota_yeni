import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const adminEmp = await prisma.employee.findFirst({ where: { email: 'admin@hiipota.com' } });
  console.log('Admin Employee:', adminEmp ? 'Exists' : 'Not Found');
}
main().finally(() => prisma.$disconnect());
