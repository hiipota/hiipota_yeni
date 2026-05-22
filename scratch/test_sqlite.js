
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const res = await prisma.$queryRawUnsafe("SELECT strftime('%Y-%m-%d %H:%M', '2026-05-06T14:47:41.724Z') as t");
  console.log('Result:', res);
}
main();
