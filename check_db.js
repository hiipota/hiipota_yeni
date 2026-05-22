const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { email: { contains: 'superadmin' } },
        { username: { contains: 'superadmin' } }
      ]
    },
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
      lockedUntil: true,
      failedLoginAttempts: true,
      passwordHash: true
    }
  });
  console.log(users);
}
main().finally(() => prisma.$disconnect());
