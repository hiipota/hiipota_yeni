
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const activityTypes = [
  "İzin Talebi Oluşturuldu",
  "Masraf Kaydı Girildi",
  "Yeni Cihaz Zimmetlendi",
  "Performans Değerlendirmesi Tamamlandı",
  "Destek Talebi Açıldı",
  "Şifre Değiştirildi",
  "Profil Bilgileri Güncellendi",
  "Eğitim Tamamlandı",
  "Belge Yüklendi",
  "Ziyaretçi Kaydı Yapıldı"
];

async function main() {
  const melisEmail = 'melis.yilmaz@teknopark.com';
  
  const melisEmp = await prisma.employee.findFirst({ where: { email: melisEmail } });
  const melisUser = await prisma.user.findFirst({ where: { email: melisEmail } });
  
  if (!melisEmp || !melisUser) {
    console.error("Melis not found!");
    return;
  }

  const tenantId = melisEmp.tenantId;

  // Delete old activities for Melis to clean up
  await prisma.activity.deleteMany({
    where: { userId: melisUser.id }
  });

  // Create 20 realistic activities
  for (let i = 0; i < 20; i++) {
    const type = activityTypes[i % activityTypes.length];
    await prisma.activity.create({
      data: {
        tenantId,
        userId: melisUser.id,
        type: 'ACTION',
        content: `Melis bir işlem gerçekleştirdi (${type})`,
        createdAt: new Date(2026, 3, 30, 0, i),
      }
    });
  }
  console.log("Created 20 realistic activities for Melis.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
