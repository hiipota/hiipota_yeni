
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find or create a tenant
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Teknopark A.Ş.',
        slug: 'teknopark',
      },
    });
  }

  // Find or create Melis Yılmaz
  let melis = await prisma.employee.findUnique({
    where: { email: 'melis.yilmaz@teknopark.com.tr' },
  });

  if (!melis) {
    melis = await prisma.employee.create({
      data: {
        firstName: 'Melis',
        lastName: 'Yılmaz',
        email: 'melis.yilmaz@teknopark.com.tr',
        department: 'Yazılım Geliştirme',
        title: 'Kıdemli Proje Yöneticisi',
        tenantId: tenant.id,
      },
    });
  }

  // Create a User for Melis if it doesn't exist
  let melisUser = await prisma.user.findUnique({
    where: { email: 'melis.yilmaz@teknopark.com.tr' },
  });

  if (!melisUser) {
    melisUser = await prisma.user.create({
      data: {
        username: 'melisyilmaz',
        email: 'melis.yilmaz@teknopark.com.tr',
        passwordHash: '$2a$12$K7nzm9Zp.vJ9v.q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q', // fake hash
        firstName: 'Melis',
        lastName: 'Yılmaz',
        role: 'EMPLOYEE',
        tenantId: tenant.id,
      },
    });
    
    await prisma.employee.update({
      where: { id: melis.id },
      data: { userId: melisUser.id }
    });
  }

  // Add more personnel
  const personnel = [
    { first: 'Can', last: 'Demir', email: 'can.demir@teknopark.com.tr', dept: 'Tasarım' },
    { first: 'Ayşe', last: 'Kaya', email: 'ayse.kaya@teknopark.com.tr', dept: 'Yazılım Geliştirme' },
    { first: 'Emre', last: 'Aydın', email: 'emre.aydin@teknopark.com.tr', dept: 'Pazarlama' },
  ];

  for (const p of personnel) {
    let emp = await prisma.employee.findUnique({ where: { email: p.email } });
    if (!emp) {
      emp = await prisma.employee.create({
        data: {
          firstName: p.first,
          lastName: p.last,
          email: p.email,
          department: p.dept,
          tenantId: tenant.id,
        },
      });
      
      const user = await prisma.user.create({
        data: {
          username: p.first.toLowerCase() + p.last.toLowerCase(),
          email: p.email,
          passwordHash: '$2a$12$K7nzm9Zp.vJ9v.q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q9q',
          firstName: p.first,
          lastName: p.last,
          role: 'EMPLOYEE',
          tenantId: tenant.id,
        },
      });
      
      await prisma.employee.update({
        where: { id: emp.id },
        data: { userId: user.id }
      });
    }
  }

  // Create a Project
  const project = await prisma.proje.create({
    data: {
      proje_adi: 'Yeni Nesil ERP Entegrasyonu',
      aciklama: 'Teknopark bünyesindeki tüm süreçlerin dijitalleştirilmesi projesi.',
      sirket_id: tenant.id,
      olusturucu_id: melisUser.id,
      baslangic_tarihi: new Date(),
      bitis_tarihi: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      durum: 'Aktif',
    }
  });

  // Create some tasks
  const tasks = [
    { name: 'Analiz ve Planlama', desc: 'Süreç analizlerinin yapılması ve kapsamın belirlenmesi.', status: 'Tamamlandı' },
    { name: 'Veritabanı Tasarımı', desc: 'Prisma schema ve migration süreçlerinin yönetimi.', status: 'Devam Ediyor' },
    { name: 'Frontend Geliştirme', desc: 'Next.js ile modern UI bileşenlerinin oluşturulması.', status: 'Yapılacak' },
    { name: 'AI Entegrasyonu', desc: 'LLM modelleri ile akıllı asistan modülünün bağlanması.', status: 'Yapılacak' },
  ];

  for (const t of tasks) {
    const task = await prisma.gorev.create({
      data: {
        gorev_adi: t.name,
        aciklama: t.desc,
        durum: t.status,
        proje_id: project.id,
        olusturan_id: melisUser.id,
        tamamlanma_orani: t.status === 'Tamamlandı' ? 100 : t.status === 'Devam Ediyor' ? 45 : 0,
        atananlar: {
          create: { kullanici_id: melisUser.id }
        }
      }
    });

    // Add some subtasks for 'Veritabanı Tasarımı'
    if (t.name === 'Veritabanı Tasarımı') {
      await prisma.altGorev.createMany({
        data: [
          { gorev_id: task.id, alt_gorev_adi: 'ER Diyagramı Çizimi', durum: 'Tamamlandı' },
          { gorev_id: task.id, alt_gorev_adi: 'Prisma Model Tanımları', durum: 'Devam Ediyor' },
          { gorev_id: task.id, alt_gorev_adi: 'Seed Data Hazırlığı', durum: 'Beklemede' },
        ]
      });
      
      await prisma.gorevYorum.create({
        data: {
          gorev_id: task.id,
          kullanici_id: melisUser.id,
          yorum_metni: 'Modelleri @can.demir ile birlikte üzerinden geçtik, onay bekliyor.'
        }
      });
    }
  }

  // Create Project Mail Settings
  await prisma.projeMailAyari.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      yeni_gorev_konu: 'Yeni Görev Atandı: {gorev_adi}',
      yeni_gorev_body: 'Sayın {kullanici_adi}, {proje_adi} projesi kapsamında size yeni bir görev atandı. Detaylar: {gorev_aciklama}',
      gecikme_konu: 'Geciken Görev Hatırlatması: {gorev_adi}',
      gecikme_body: 'Dikkat! {gorev_adi} isimli görevin termin süresi geçmiştir.',
      tamamlandi_konu: 'Görev Tamamlandı: {gorev_adi}',
      tamamlandi_body: '{gorev_adi} görevi {tamamlayan_kisi} tarafından başarıyla tamamlandı.',
      mention_konu: 'Bir görevde sizden bahsedildi',
      mention_body: '{yazan_kisi} bir görev yorumunda sizden bahsetti: {yorum_metni}'
    }
  });

  console.log('Seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
