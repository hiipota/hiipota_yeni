
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Performans Test Datası Bağlantıları Onarılıyor...');

  const companies = [
    { slug: 'teknopark' },
    { slug: 'global-lojistik' },
    { slug: 'arge-muh' },
    { slug: 'akdeniz-enerji' },
    { slug: 'sehir-hastanesi' },
  ];

  for (const company of companies) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: company.slug } });
    if (!tenant) continue;

    console.log(`🔗 ${tenant.name} için kullanıcı-personel bağları kuruluyor...`);

    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id }
    });

    for (const emp of employees) {
      // Bu personelin e-maili ile eşleşen kullanıcıyı bul
      const user = await prisma.user.findUnique({
        where: { username: emp.email }
      });

      if (user) {
        // Personeli kullanıcıya bağla
        await prisma.employee.update({
          where: { id: emp.id },
          data: { userId: user.id }
        });
        
        // Kullanıcıyı da (isAlsoEmployee ise) güncelle
        await prisma.user.update({
          where: { id: user.id },
          data: { isAlsoEmployee: true }
        });
      }
    }
  }

  console.log('✅ İşlem Tamamlandı! Personel ve Kullanıcı hesapları başarıyla birbirine bağlandı.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
