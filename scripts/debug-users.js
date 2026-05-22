const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { role: 'SUPER_ADMIN' },
    select: { email: true, username: true, id: true }
  });
  console.log('Super Admins:', JSON.stringify(users, null, 2));

  const allEmps = await prisma.employee.findMany({
    take: 10,
    select: { email: true, firstName: true }
  });
  console.log('Sample Employees:', JSON.stringify(allEmps, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
