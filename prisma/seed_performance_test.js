
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Performans Test Datası Oluşturma İşlemi Başladı (JS V3)...');

  const passwordHash = await bcrypt.hash('123456', 10);
  const allModules = [
    'onboarding_settings', 'onboarding_tracking', 'leave', 'performance', 
    'performance360', 'assets', 'announcements', 'expense', 'bank', 
    'compliance', 'movements', 'overtime', 'fleet', 'projects', 'surveys', 'crm'
  ];

  const companies = [
    { name: 'Teknopark Bilişim A.Ş.', slug: 'teknopark', theme: '#0ea5e9' },
    { name: 'Global Lojistik Ltd.', slug: 'global-lojistik', theme: '#10b981' },
    { name: 'Ar-Ge Mühendislik Çözümleri', slug: 'arge-muh', theme: '#f59e0b' },
    { name: 'Akdeniz Enerji Sistemleri', slug: 'akdeniz-enerji', theme: '#ef4444' },
    { name: 'Şehir Hastanesi Yönetim', slug: 'sehir-hastanesi', theme: '#8b5cf6' },
  ];

  const departments = ['İK', 'IT', 'Finans', 'Satış', 'Operasyon'];
  const titles = ['Uzman', 'Müdür', 'Direktör', 'Analist', 'Stajyer', 'Takım Lideri'];

  for (const company of companies) {
    console.log(`🏢 Şirket Oluşturuluyor: ${company.name}`);
    
    const tenant = await prisma.tenant.upsert({
      where: { slug: company.slug },
      update: {
        activeModules: JSON.stringify(allModules),
        maxEmployees: 200,
        isActive: true,
      },
      create: {
        name: company.name,
        slug: company.slug,
        themeColor: company.theme,
        activeModules: JSON.stringify(allModules),
        maxEmployees: 200,
        isActive: true,
      }
    });

    // Departmanları oluştur
    for (const deptName of departments) {
      await prisma.department.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name: deptName } },
        update: {},
        create: {
          name: deptName,
          tenantId: tenant.id,
        }
      });
    }

    // Personelleri oluştur (50 adet)
    console.log(`👥 ${company.name} için 50 personel oluşturuluyor...`);
    
    for (let i = 1; i <= 50; i++) {
      let fName = `Personel${i}`;
      let lName = company.slug.toUpperCase().replace(/-/g, ' ');
      let email = `${company.slug}.p${i}@hiipota-test.com`;

      // Özel durum: Melis Yılmaz (Teknopark)
      if (company.slug === 'teknopark' && i === 1) {
        fName = 'Melis';
        lName = 'Yılmaz';
        email = 'melis.yilmaz@teknopark.com';
      }

      const employee = await prisma.employee.upsert({
        where: { email },
        update: {
            employmentStatus: 'ACTIVE',
            firstName: fName,
            lastName: lName,
        },
        create: {
          tenantId: tenant.id,
          firstName: fName,
          lastName: lName,
          email: email,
          department: departments[i % departments.length],
          title: titles[i % titles.length],
          employmentStatus: 'ACTIVE',
          hireDate: new Date(),
          salary: 35000 + (i * 1000),
          phone: `555000${i.toString().padStart(4, '0')}`,
          systemCode: Math.floor(100000 + Math.random() * 900000),
        }
      });

      // Kullanıcı oluştur - E-mail üzerinden kontrol
      await prisma.user.upsert({
        where: { email: email }, // V3 Fix
        update: {
            username: email,
            firstName: fName,
            lastName: lName,
        },
        create: {
          tenantId: tenant.id,
          username: email,
          email: email,
          passwordHash: passwordHash,
          role: i === 1 ? 'COMPANY_ADMIN' : 'EMPLOYEE',
          firstName: fName,
          lastName: lName,
          isAlsoEmployee: true,
        }
      });

      // Modül Datası
      if (i <= 10) {
        try {
          // İzin talebi ekleme
          const existingLeave = await prisma.leaveRequest.findFirst({
            where: { employeeId: employee.id }
          });

          if (!existingLeave) {
            await prisma.leaveRequest.create({
              data: {
                tenantId: tenant.id,
                employeeId: employee.id,
                leaveType: 'Yıllık İzin',
                startDate: new Date(),
                endDate: new Date(Date.now() + 86400000 * 3),
                totalDays: 3,
                status: i % 3 === 0 ? 'PENDING' : 'APPROVED',
                reason: 'Sistem testi için otomatik oluşturulan izin.',
              }
            });
          }

          const existingExpense = await prisma.expense.findFirst({
            where: { employeeId: employee.id }
          });

          if (!existingExpense) {
            await prisma.expense.create({
              data: {
                tenantId: tenant.id,
                employeeId: employee.id,
                title: `Operasyonel Harcama - P${i}`,
                amount: 1500.75 + (i * 100),
                category: 'Diğer',
                status: i % 2 === 0 ? 'PENDING' : 'APPROVED',
              }
            });
          }
        } catch (err) {
          // Devam et
        }
      }
    }
  }

  console.log('✅ İşlem Tamamlandı! 5 Şirket ve 250+ Personel oluşturuldu.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
