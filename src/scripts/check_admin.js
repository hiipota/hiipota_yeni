const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAdmin() {
  const admin = await prisma.user.findFirst({
    where: { OR: [{ role: 'SUPER_ADMIN' }, { username: { contains: 'admin' } }] }
  });
  console.log('Admin User Found:', admin);
}

checkAdmin().catch(console.error).finally(() => prisma.$disconnect());
