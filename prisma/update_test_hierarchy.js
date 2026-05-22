
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Performans Test Datası Güncelleniyor (Hiyerarşi & Şifre)...');

  // Yeni şifre hash'i
  const passwordHash = await bcrypt.hash('Demo123!', 10);
  
  const companies = [
    { slug: 'teknopark' },
    { slug: 'global-lojistik' },
    { slug: 'arge-muh' },
    { slug: 'akdeniz-enerji' },
    { slug: 'sehir-hastanesi' },
  ];

  const departments = ['İK', 'IT', 'Finans', 'Satış', 'Operasyon'];

  for (const company of companies) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: company.slug } });
    if (!tenant) continue;

    console.log(`🏢 ${tenant.name} hiyerarşisi düzenleniyor...`);

    // Önce bu şirketteki tüm çalışanları çekelim
    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id },
      orderBy: { hireDate: 'asc' } // Oluşturulma sırasına göre
    });

    if (employees.length < 50) {
      console.log(`Uyarı: ${tenant.name} şirketinde beklenen sayıda personel bulunamadı.`);
      continue;
    }

    // 1. Personel: CEO / Genel Müdür
    const ceo = employees[0];
    
    // 2-6. Personeller: Departman Müdürleri
    const managers = {
      'İK': employees[1],
      'IT': employees[2],
      'Finans': employees[3],
      'Satış': employees[4],
      'Operasyon': employees[5]
    };

    // Tüm personelleri güncelle
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      let managerId = null;

      if (i === 0) {
        // CEO'nun yöneticisi yok
        managerId = null;
      } else if (i >= 1 && i <= 5) {
        // Müdürler doğrudan CEO'ya bağlı
        managerId = ceo.id;
      } else {
        // Diğerleri kendi departman müdürlerine bağlı
        const dept = emp.department || 'İK';
        managerId = managers[dept]?.id || ceo.id;
      }

      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          reportingManagerId: managerId,
          leaveApprover1Id: managerId || ceo.id, // İzin onaycısı da yöneticisi olsun
        }
      });

      // Şifreyi güncelle (User tablosunda)
      if (emp.email) {
        await prisma.user.updateMany({
          where: { email: emp.email },
          data: { passwordHash: passwordHash }
        });
      }
    }
  }

  console.log('✅ İşlem Tamamlandı! Hiyerarşi atandı ve tüm şifreler "Demo123!" olarak güncellendi.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
