const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUsers() {
  const users = await prisma.user.findMany({
    select: { username: true, role: true }
  });
  console.log('Users and Roles:', users);
}

checkUsers().catch(console.error).finally(() => prisma.$disconnect());
