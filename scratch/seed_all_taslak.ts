import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Filling ALL Empty Surveys with Test Questions ---');

  const surveys = await prisma.$queryRawUnsafe<any[]>('SELECT id, adi FROM cma_anket');

  for (const survey of surveys) {
    const anketId = survey.id;
    
    // Check if it has any subjects
    const konular = await prisma.$queryRawUnsafe<any[]>('SELECT id FROM cma_konu WHERE anket_id = ?', anketId);
    
    if (konular.length === 0) {
      console.log(`Survey "${survey.adi}" (ID: ${anketId}) is completely empty. Seeding...`);
      
      // Insert Konu
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_konu (anket_id, sira, konu_adi, sistem_konu)
        VALUES (?, ?, ?, ?)
      `, anketId, 1, "Genel Değerlendirme", 0);
      
      const newKonu = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM cma_konu WHERE anket_id = ? ORDER BY id DESC LIMIT 1`, anketId);
      const konuId = newKonu[0].id;

      // Insert Sorular
      const sorular = [
        "Şirket kültürümüz yenilikçi fikirleri desteklemektedir.",
        "Yöneticim, mesleki gelişimim için bana rehberlik eder.",
        "Aldığım ücret ve yan haklardan memnunum.",
        "İş-özel hayat dengesini kurabiliyorum.",
        "Ekip içi iletişim ve işbirliği güçlüdür."
      ];

      for (let i = 0; i < sorular.length; i++) {
        await prisma.$executeRawUnsafe(`
          INSERT INTO cma_soru (konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, konuId, sorular[i], 1, 1, 0, 0, 1);
      }
      
      console.log(`Added 5 questions to ${survey.adi}`);
    } else {
       // It has subjects, check if it has questions
       const hasQuestions = await prisma.$queryRawUnsafe<any[]>('SELECT id FROM cma_soru WHERE konu_id = ?', konular[0].id);
       if (hasQuestions.length === 0) {
          // Add questions to the existing first subject
          console.log(`Survey "${survey.adi}" (ID: ${anketId}) has a subject but no questions. Seeding...`);
          const konuId = konular[0].id;
          const sorular = [
            "Liderlik ekibi şirketin vizyonunu net bir şekilde iletiyor.",
            "Çalışma ortamımız yeterince güvenli ve sağlıklıdır.",
            "Gerektiğinde yöneticimden destek alabiliyorum."
          ];
          for (let i = 0; i < sorular.length; i++) {
            await prisma.$executeRawUnsafe(`
              INSERT INTO cma_soru (konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `, konuId, sorular[i], 1, 1, 0, 0, 1);
          }
       }
    }
  }

  console.log('--- All Empty Surveys Filled ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
