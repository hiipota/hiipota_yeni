const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Checking CmaAnket...");
    const anketler = await prisma.$queryRaw`SELECT * FROM cma_anket`;
    console.log(`Found ${anketler.length} anketler`);
    
    console.log("Checking CmaAiRapor...");
    const raporlar = await prisma.$queryRaw`SELECT * FROM cma_ai_rapor`;
    console.log(`Found ${raporlar.length} raporlar`);

    // Check for weird values in dates
    anketler.forEach(a => {
      if (isNaN(new Date(a.baslangic_tarihi).getTime())) console.error(`Invalid baslangic_tarihi in ID ${a.id}: ${a.baslangic_tarihi}`);
      if (isNaN(new Date(a.bitis_tarihi).getTime())) console.error(`Invalid bitis_tarihi in ID ${a.id}: ${a.bitis_tarihi}`);
    });

  } catch (e) {
    console.error("DB Error:", e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
