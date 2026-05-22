const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkLogs() {
  console.log("--- LATEST SESSION LOGS ---");
  const logs = await prisma.sessionLog.findMany({
    orderBy: { loginAt: 'desc' },
    take: 10,
    select: {
      id: true,
      username: true,
      status: true,
      loginAt: true,
      lastSeenAt: true,
      logoutReason: true
    }
  });
  console.table(logs);

  console.log("\n--- RECENTLY UPDATED USERS ---");
  const users = await prisma.user.findMany({
    orderBy: { lastSeenAt: 'desc' },
    take: 5,
    select: {
      email: true,
      lastLoginAt: true,
      lastSeenAt: true,
      lastLogoutAt: true,
      logoutReason: true
    }
  });
  console.table(users);
  
  await prisma.$disconnect();
}

checkLogs();
