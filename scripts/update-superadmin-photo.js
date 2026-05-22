const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const superAdmins = await prisma.user.findMany({
    where: { role: 'SUPER_ADMIN' },
    select: { email: true }
  });

  for (const admin of superAdmins) {
    if (admin.email) {
      await prisma.employee.updateMany({
        where: { email: admin.email },
        data: { photoUrl: '/superman-logo.png' }
      });
      console.log(`Updated photo for ${admin.email}`);
    }
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
