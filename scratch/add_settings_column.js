const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Adding son_soru_seti column to cma_sirket_ayar...");
    await prisma.$executeRawUnsafe(`
      ALTER TABLE cma_sirket_ayar ADD COLUMN son_soru_seti TEXT;
    `).catch(e => console.log("Column might already exist or table missing."));
    
    console.log("Done.");
  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
