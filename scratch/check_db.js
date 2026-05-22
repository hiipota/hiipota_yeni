const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const tables = await prisma.$queryRaw`SELECT name FROM sqlite_master WHERE type='table'`;
    console.log("Tables in DB:", tables);
    
    const count = await prisma.$queryRaw`SELECT COUNT(*) as c FROM cma_anket`;
    console.log("Count in cma_anket:", count);
  } catch (e) {
    console.error("Verification failed:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
