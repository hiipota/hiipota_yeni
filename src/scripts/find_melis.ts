import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const m = await prisma.employee.findMany({
    where: { firstName: { contains: 'Melis' } }
  });
  console.log(JSON.stringify(m, null, 2));
}

main().catch(console.error).finally(async () => await prisma.$disconnect());
