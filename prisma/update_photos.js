
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Personel Profil Fotoğrafları ve Cinsiyet Bilgileri Güncelleniyor...');

  const femaleNames = ['Melis', 'Ayşe', 'Fatma', 'Zeynep', 'Elif', 'Merve', 'Selin', 'Pelin', 'İrem', 'Gamze', 'Burcu', 'Özge', 'Cansu', 'Gizem', 'Ece', 'Derya', 'Aslı', 'Buse', 'Ceren', 'Nilay'];
  const maleNames = ['Ahmet', 'Mehmet', 'Ali', 'Veli', 'Can', 'Burak', 'Murat', 'Emre', 'Gökhan', 'Tolga', 'Yusuf', 'Hakan', 'Arda', 'Enes', 'Volkan', 'Oğuz', 'Fatih', 'Mert', 'Onur', 'Sarp'];

  const companies = ['teknopark', 'global-lojistik', 'arge-muh', 'akdeniz-enerji', 'sehir-hastanesi'];

  for (const slug of companies) {
    const tenant = await prisma.tenant.findUnique({ where: { slug } });
    if (!tenant) continue;

    console.log(`📸 ${tenant.name} personelleri için görselleştirme yapılıyor...`);

    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id }
    });

    for (const emp of employees) {
      let gender = 'MALE';
      let photoUrl = '';

      // İsimden cinsiyet tahmini (Basit mantık)
      if (femaleNames.includes(emp.firstName) || emp.firstName === 'Melis') {
        gender = 'FEMALE';
        // Gerçekçi kadın avatarı
        photoUrl = `https://xsgames.co/randomusers/assets/avatars/female/${Math.floor(Math.random() * 50)}.jpg`;
      } else if (maleNames.includes(emp.firstName)) {
        gender = 'MALE';
        // Gerçekçi erkek avatarı
        photoUrl = `https://xsgames.co/randomusers/assets/avatars/male/${Math.floor(Math.random() * 50)}.jpg`;
      } else {
        // İsmi listede yoksa rastgele ata ama tutarlı olsun
        const isFemale = Math.random() > 0.5;
        gender = isFemale ? 'FEMALE' : 'MALE';
        photoUrl = `https://xsgames.co/randomusers/assets/avatars/${isFemale ? 'female' : 'male'}/${Math.floor(Math.random() * 50)}.jpg`;
      }

      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          gender: gender,
          photoUrl: photoUrl
        }
      });
    }
  }

  console.log('✅ İşlem Tamamlandı! Tüm personeller gerçekçi fotoğraflara ve cinsiyet bilgilerine kavuştu.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
