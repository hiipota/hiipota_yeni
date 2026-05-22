const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const tenant = await prisma.tenant.findFirst({ where: { name: { contains: "Tekno" } } });
    const realTenantId = tenant ? tenant.id : "cmoj1b8nu0001raypcz9ziggx";

    console.log(`Ensuring Mock Surveys exist in DB for tenant: ${realTenantId}`);

    // Insert mock surveys with explicit IDs to match frontend fallbacks
    const mockSurveys = [
      { id: 1001, adi: '2024 Kurumsal Baglilik Analizi', durum: 'yayinda' },
      { id: 1002, adi: 'Liderlik ve Yonetim Geri Bildirimi', durum: 'bitti' },
      { id: 1003, adi: 'Hibrit Calisma Modeli Degerlendirmesi', durum: 'taslak' }
    ];

    for (const s of mockSurveys) {
      await prisma.$executeRawUnsafe(`
        INSERT OR REPLACE INTO cma_anket (id, sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum)
        VALUES (${s.id}, '${realTenantId}', '${s.adi}', '2024', '2024-01-01', '2024-12-31', '${s.durum}');
      `);
    }

    console.log("Mock Surveys registered in DB.");

  } catch (error) {
    console.error("Seed error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
