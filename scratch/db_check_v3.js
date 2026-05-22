
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const fs = require('fs');
const path = require('path');

async function main() {
  const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
  console.log('--- DATABASE SIZE REPORT ---');
  if (fs.existsSync(dbPath)) {
    const stats = fs.statSync(dbPath);
    console.log('Total File Size:', (stats.size / (1024 * 1024)).toFixed(2), 'MB');
  }

  try {
     const sizes = await prisma.$queryRawUnsafe("SELECT name, (SUM(pgsize) / 1024.0 / 1024.0) as size_mb FROM dbstat GROUP BY name ORDER BY size_mb DESC LIMIT 20");
     console.table(sizes);
  } catch (e) {
     const tables = ['SystemLog', 'SessionLog', 'AuditLog', 'Activity', 'Notification'];
     for (const t of tables) {
       try {
         const res = await prisma.$queryRawUnsafe("SELECT COUNT(*) as c FROM " + t);
         console.log(t + " Count: ", res[0].c);
       } catch(ee) {}
     }
  }
  process.exit(0);
}

main();
