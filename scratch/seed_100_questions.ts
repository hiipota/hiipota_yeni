import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Seeding 100 Questions for Survey ID: 1 ---');
  const anketId = 1;

  // 1. Delete existing answers, questions, subjects for Anket 1
  await prisma.$executeRawUnsafe(`DELETE FROM cma_cevap WHERE anket_id = ?`, anketId);
  await prisma.$executeRawUnsafe(`DELETE FROM cma_yanit_durum WHERE anket_id = ?`, anketId);
  await prisma.$executeRawUnsafe(`DELETE FROM cma_soru WHERE konu_id IN (SELECT id FROM cma_konu WHERE anket_id = ?)`, anketId);
  await prisma.$executeRawUnsafe(`DELETE FROM cma_konu WHERE anket_id = ?`, anketId);

  // 2. Define 5 Topics
  const konularList = [
    "Liderlik ve Yönetim Algısı",
    "Çalışma Ortamı ve Fiziksel Şartlar",
    "Kurumsal Kültür ve Aidiyet",
    "İletişim ve Takım Çalışması",
    "Kariyer Gelişimi ve Yan Haklar"
  ];

  for (let i = 0; i < konularList.length; i++) {
    const konuAdi = konularList[i];
    
    // Insert Konu
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_konu (anket_id, sira, konu_adi, sistem_konu)
      VALUES (?, ?, ?, ?)
    `, anketId, i + 1, konuAdi, 0);

    const newKonu = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM cma_konu WHERE anket_id = ? AND konu_adi = ? ORDER BY id DESC LIMIT 1`, anketId, konuAdi);
    const konuId = newKonu[0].id;

    // Insert 20 Questions for this Konu
    for (let j = 1; j <= 20; j++) {
      const soruMetni = `${konuAdi} başlığı altındaki detaylı değerlendirme sorusu #${j}. Lütfen bu konudaki düşüncenizi belirtin.`;
      
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_soru (konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, konuId, soruMetni, 1, 1, 0, 0, 1);
    }
    
    console.log(`Added topic: "${konuAdi}" with 20 questions.`);
  }

  console.log('--- Successfully seeded 100 questions (5 pages x 20 questions) for Survey 1 ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
