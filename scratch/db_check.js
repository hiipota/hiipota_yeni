
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const fs = require('fs');
const path = require('path');

async function main() {
  const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
  console.log('DB Path:', dbPath);
  if (fs.existsSync(dbPath)) {
    const stats = fs.statSync(dbPath);
    console.log('Total File Size:', (stats.size / (1024 * 1024)).toFixed(2), 'MB');
  }

  // Get table counts
  const tables = ['SessionLog', 'SystemLog', 'User', 'Tenant', 'AuditLog'];
  for (const table of tables) {
    try {
      const count = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM ${table}`);
      console.log(`${table} count:`, count[0].count);
    } catch (e) {
      console.log(`${table} table not found or error.`);
    }
  }

  // Check SQLite specific table sizes if possible (simplified)
  try {
     const sizes = await prisma.$queryRawUnsafe(`
        SELECT name, (SUM(pgsize) / 1024.0 / 1024.0) as size_mb 
        FROM dbstat 
        GROUP BY name 
        ORDER BY size_mb DESC
     `);
     console.log('Table Sizes (Estimated via dbstat):');
     console.table(sizes);
  } catch (e) {
     console.log('dbstat not available (requires SQLite compiled with SQLITE_ENABLE_DBSTAT_VTAB)');
  }
}

main();
