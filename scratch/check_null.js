const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const info = await prisma.$queryRawUnsafe(`PRAGMA table_info(SessionLog)`);
  console.log(info);
  await prisma.$disconnect();
}

main().catch(console.error);
