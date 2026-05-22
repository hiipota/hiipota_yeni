import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Fixing Date Formats in SQLite for Prisma ---');

  // SQLite uses simple strings. Prisma expects ISO8601.
  // We'll update all dates to have T00:00:00.000Z
  
  await prisma.$executeRawUnsafe(`
    UPDATE cma_anket 
    SET baslangic_tarihi = baslangic_tarihi || 'T00:00:00.000Z'
    WHERE baslangic_tarihi NOT LIKE '%T%';
  `);

  await prisma.$executeRawUnsafe(`
    UPDATE cma_anket 
    SET bitis_tarihi = bitis_tarihi || 'T00:00:00.000Z'
    WHERE bitis_tarihi NOT LIKE '%T%';
  `);

  await prisma.$executeRawUnsafe(`
    UPDATE cma_anket 
    SET created_at = REPLACE(created_at, ' ', 'T') || '.000Z'
    WHERE created_at NOT LIKE '%T%';
  `);

  console.log('--- Date Fix Completed ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
