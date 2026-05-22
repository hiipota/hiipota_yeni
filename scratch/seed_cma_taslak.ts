import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenantSlugs = ['tekno-park', 'teknopark'];
  
  console.log('--- Seeding Missing TASLAK Survey (For Melis) ---');

  for (const slug of tenantSlugs) {
    const tenant = await prisma.tenant.findFirst({ where: { slug } });
    if (!tenant) continue;

    console.log(`Processing tenant: ${slug}`);

    // Check if TASLAK exists
    const existing = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM cma_anket WHERE sirket_id = ? AND adi = ?`, tenant.id, "TASLAK 2024 Anketi");
    
    if (existing && existing.length > 0) {
      console.log('TASLAK 2024 Anketi already exists.');
      continue;
    }

    // Insert Survey
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_anket (sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, tenant.id, "TASLAK 2024 Anketi", "2024 - Q2", "2024-06-01", "2024-06-30", "taslak", new Date().toISOString());

    const newSurvey = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM cma_anket WHERE sirket_id = ? AND adi = ? ORDER BY id DESC LIMIT 1`, tenant.id, "TASLAK 2024 Anketi");
    const anketId = newSurvey[0].id;

    // Insert Konu
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_konu (anket_id, sira, konu_adi, sistem_konu)
      VALUES (?, ?, ?, ?)
    `, anketId, 1, "Çalışma Ortamı ve Şartlar", 0);

    const newKonu = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM cma_konu WHERE anket_id = ? ORDER BY id DESC LIMIT 1`, anketId);
    const konuId = newKonu[0].id;

    // Insert Sorular
    const sorular = [
      "Çalışma ortamının fiziksel şartlarından memnunum.",
      "İhtiyaç duyduğum ekipmanlara kolayca ulaşabiliyorum.",
      "Uzaktan/Hibrit çalışma imkanları verimliliğimi artırıyor."
    ];

    for (const soru of sorular) {
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_soru (konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, konuId, soru, 1, 1, 0, 0, 1);
    }

    console.log(`Successfully seeded TASLAK 2024 Anketi (ID: ${anketId}) with questions.`);
  }

  console.log('--- Seeding Completed ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
