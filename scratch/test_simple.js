const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Creating test_simple table...");
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS test_simple;`);
    await prisma.$executeRawUnsafe(`CREATE TABLE test_simple (id INTEGER PRIMARY KEY, val TEXT);`);
    await prisma.$executeRawUnsafe(`INSERT INTO test_simple (val) VALUES ('hello');`);
    await prisma.$executeRawUnsafe(`INSERT INTO test_simple (val) VALUES ('world');`);
    
    const results = await prisma.$queryRaw`SELECT * FROM test_simple`;
    console.log("Test Simple Results:", results);
  } catch (e) {
    console.error("Test failed:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
