const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAdmin() {
  const admin = await prisma.user.findFirst({
    where: { OR: [{ role: 'SUPER_ADMIN' }, { username: { contains: 'admin' } }] }
  });
  if (admin) {
    console.log('ROLE:', admin.role);
    console.log('USERNAME:', admin.username);
  } else {
    console.log('NO ADMIN FOUND');
  }
}

checkAdmin().catch(console.error).finally(() => prisma.$disconnect());
