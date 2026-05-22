const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const u = await prisma.user.findUnique({
    where: { email: 'superadmin@hiipota.com' }
  });
  console.log('User found:', !!u);
  if (u) {
    console.log('Role:', u.role);
    console.log('Username:', u.username);
  }
}

run().catch(console.error).finally(() => prisma.$disconnect());
