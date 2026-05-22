const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const admins = await prisma.employee.findMany({
    where: { photoUrl: { contains: 'superman' } },
    select: { email: true, photoUrl: true }
  });
  console.log(JSON.stringify(admins, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
