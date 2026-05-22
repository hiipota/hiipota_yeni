import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmoj1b8nu0001raypcz9ziggx'; // TeknoPark Bilişim
  
  console.log('--- Seeding 3 Sample Survey Result Sets (High Participation) ---');

  const surveys = [
    { id: 101, adi: '2024 Yılı Genel Çalışan Deneyimi', donem: '2024 - 1. Dönem', durum: 'bitti', start: '2024-01-01', end: '2024-02-01' },
    { id: 102, adi: 'Hibrit Çalışma ve Verimlilik Analizi', donem: '2024 - 1. Dönem', durum: 'bitti', start: '2024-02-15', end: '2024-03-15' },
    { id: 103, adi: 'Yönetim ve Liderlik Algısı', donem: '2024 - 2. Dönem', durum: 'yayinda', start: '2024-05-01', end: '2024-06-01' }
  ];

  for (const s of surveys) {
    // 1. Create Survey
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_anket (id, sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum, created_at)
      VALUES (${s.id}, '${tenantId}', '${s.adi}', '${s.donem}', '${s.start}', '${s.end}', '${s.durum}', '${s.start} 10:00:00')
      ON CONFLICT(id) DO UPDATE SET durum = '${s.durum}', baslangic_tarihi = '${s.start}', bitis_tarihi = '${s.end}';
    `);

    // 2. Generate Participants
    const participantCount = s.durum === 'yayinda' ? 15 : (Math.floor(Math.random() * 5) + 45);
    
    // 3. Clear old responses
    await prisma.$executeRawUnsafe(`DELETE FROM cma_cevap WHERE anket_id = ${s.id}`);
    await prisma.$executeRawUnsafe(`DELETE FROM cma_yanit_durum WHERE anket_id = ${s.id}`);

    for (let i = 1; i <= participantCount; i++) {
      const hash = `user_${i}_hash_${s.id}`;
      
      // Comments
      if (i % 3 === 0) {
        const sampleComments = [
          "Kariyer gelişim fırsatları daha net olmalı.",
          "Hibrit çalışma düzeninden çok memnunum, devam etmeli.",
          "Yönetim ile iletişimimiz güçlenmeli.",
          "Yan haklar piyasaya göre geride kalıyor.",
          "Ekip ruhu harika ama iş yükü bazen dengesiz.",
          "Eğitim bütçesi artırılmalı."
        ];
        const randomComment = sampleComments[Math.floor(Math.random() * sampleComments.length)];
        await prisma.$executeRawUnsafe(`
          INSERT INTO cma_cevap (uuid_hash, anket_id, soru_id, cevap, free_text, is_draft, timestamp) 
          VALUES ('${hash}', ${s.id}, 10, 0, '${randomComment}', 0, '2024-01-15 12:00:00')
        `);
      }

      // Answers (Topic 1-8)
      for (let topicId = 1; topicId <= 8; topicId++) {
        const baseScore = Math.random() * 1.5 + 3.2; 
        for (let qIdx = 0; qIdx < 3; qIdx++) {
            const qId = 10 + ((topicId - 1) * 15) + qIdx; 
            const val = Math.min(5, Math.max(1, Math.round(baseScore + (Math.random() - 0.5))));
            await prisma.$executeRawUnsafe(`
              INSERT INTO cma_cevap (uuid_hash, anket_id, soru_id, cevap, is_draft, timestamp) 
              VALUES ('${hash}', ${s.id}, ${qId}, ${val}, 0, '2024-01-15 12:00:00')
            `);
        }
      }
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_yanit_durum (uuid_hash, anket_id, durum) 
        VALUES ('${hash}', ${s.id}, 'tamamlandi') 
        ON CONFLICT(uuid_hash, anket_id) DO UPDATE SET durum='tamamlandi'
      `);
    }
    console.log(`- ${s.adi} status: ${s.durum}, participants: ${participantCount} seeded.`);
  }

  console.log('--- Sample Data Seeded Successfully ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
