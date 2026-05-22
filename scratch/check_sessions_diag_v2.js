const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkLogs() {
  const logs = await prisma.sessionLog.findMany({
    orderBy: { loginAt: 'desc' },
    take: 5
  });
  console.log("SESSION_LOGS:", JSON.stringify(logs, null, 2));

  const users = await prisma.user.findMany({
    where: { email: { contains: 'admin' } },
    take: 5
  });
  console.log("ADMIN_USERS:", JSON.stringify(users, null, 2));
  
  await prisma.$disconnect();
}

checkLogs();
