const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const logs = await prisma.sessionLog.findMany({
    include: { tenant: { select: { name: true } } }
  });
  console.log('--- SESSION LOGS ---');
  console.log(JSON.stringify(logs, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
