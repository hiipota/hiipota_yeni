import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmoj1b8nu0001raypcz9ziggx'; // TeknoPark Bilişim
  
  console.log('--- Seeding CMA Sample Data for TeknoPark ---');

  // 1. Clear existing sample data (optional, but good for idempotency)
  // We'll just insert new ones for now.

  // 2. Insert Topics (Konular) for the standard assessment
  const topics = [
    { id: 1, anket_id: 1, sira: 1, konu_adi: 'Kurumsal Strateji', sistem_konu: 1 },
    { id: 2, anket_id: 1, sira: 2, konu_adi: 'İnsan Kaynakları Yönetimi', sistem_konu: 1 },
    { id: 3, anket_id: 1, sira: 3, konu_adi: 'Operasyonel Süreçler', sistem_konu: 1 },
    { id: 4, anket_id: 2, sira: 1, konu_adi: 'Dijital Dönüşüm', sistem_konu: 1 }
  ];

  // 3. Insert Finished Survey
  await prisma.$executeRawUnsafe(`
    INSERT INTO cma_anket (id, sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum, created_at)
    VALUES (1, '${tenantId}', 'Kurumsal Olgunluk Analizi 2024', '2024 - 1. Dönem', '2024-01-01', '2024-02-01', 'bitti', '2024-01-01 10:00:00')
    ON CONFLICT(id) DO NOTHING
  `);

  // 4. Insert Topics for Survey 1
  await prisma.$executeRawUnsafe(`INSERT INTO cma_konu (id, anket_id, sira, konu_adi, sistem_konu) VALUES (1, 1, 1, 'Kurumsal Strateji', 1) ON CONFLICT(id) DO NOTHING`);
  await prisma.$executeRawUnsafe(`INSERT INTO cma_konu (id, anket_id, sira, konu_adi, sistem_konu) VALUES (2, 1, 2, 'İK Yönetimi', 1) ON CONFLICT(id) DO NOTHING`);

  // 5. Insert Questions
  await prisma.$executeRawUnsafe(`INSERT INTO cma_soru (id, konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif) VALUES (1, 1, 'Şirketin 5 yıllık stratejik planı çalışanlarla paylaşılıyor mu?', 1, 1, 0, 0, 1) ON CONFLICT(id) DO NOTHING`);
  await prisma.$executeRawUnsafe(`INSERT INTO cma_soru (id, konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif) VALUES (2, 2, 'Performans değerlendirme sistemi şeffaf bir şekilde işliyor mu?', 1, 1, 0, 0, 1) ON CONFLICT(id) DO NOTHING`);

  // 6. Insert Sample Answers (for 5 users)
  const users = ['user1_hash', 'user2_hash', 'user3_hash', 'user4_hash', 'user5_hash'];
  for (const hash of users) {
    const val1 = Math.floor(Math.random() * 3) + 3; // 3-5
    const val2 = Math.floor(Math.random() * 3) + 2; // 2-4
    await prisma.$executeRawUnsafe(`INSERT INTO cma_cevap (uuid_hash, anket_id, soru_id, cevap, is_draft, timestamp) VALUES ('${hash}', 1, 1, ${val1}, 0, '2024-01-15 12:00:00')`);
    await prisma.$executeRawUnsafe(`INSERT INTO cma_cevap (uuid_hash, anket_id, soru_id, cevap, is_draft, timestamp) VALUES ('${hash}', 1, 2, ${val2}, 0, '2024-01-15 12:05:00')`);
    await prisma.$executeRawUnsafe(`INSERT INTO cma_yanit_durum (uuid_hash, anket_id, durum) VALUES ('${hash}', 1, 'tamamlandi') ON CONFLICT(uuid_hash, anket_id) DO UPDATE SET durum='tamamlandi'`);
  }

  // 7. Insert AI Report for Finished Survey
  const aiReportJson = JSON.stringify({
    skorlar: { strateji: 4.2, ik: 3.5 },
    ozet: "Şirketin stratejik hizalanması güçlü ancak İK süreçlerinde gelişim alanları mevcut.",
    onay_durumu: "BAŞARILI"
  });

  await prisma.$executeRawUnsafe(`
    INSERT INTO cma_ai_rapor (anket_id, prompt_gonderilen, ai_cevap_ham, ai_rapor_json, created_at)
    VALUES (1, 'Tüm yanıtları analiz et.', 'Analiz tamamlandı...', '${aiReportJson}', '2024-02-02 14:00:00')
  `);

  // 8. Insert Active Survey
  await prisma.$executeRawUnsafe(`
    INSERT INTO cma_anket (id, sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum, created_at)
    VALUES (2, '${tenantId}', 'Dijital Dönüşüm Anketi', '2024 - 2. Dönem', '2024-05-01', '2024-06-01', 'yayinda', '2024-04-15 09:00:00')
    ON CONFLICT(id) DO NOTHING
  `);

  // 9. Insert Topic and Questions for Survey 2
  await prisma.$executeRawUnsafe(`INSERT INTO cma_konu (id, anket_id, sira, konu_adi, sistem_konu) VALUES (3, 2, 1, 'Dijitalleşme', 1) ON CONFLICT(id) DO NOTHING`);
  await prisma.$executeRawUnsafe(`INSERT INTO cma_soru (id, konu_id, soru_metni, likert_skala, zorunlu, aktif) VALUES (3, 3, 'Bulut tabanlı araçlar iş süreçlerinizi kolaylaştırıyor mu?', 1, 1, 1) ON CONFLICT(id) DO NOTHING`);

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
