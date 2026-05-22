import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Find or Create Tenant
  let tenant = await prisma.tenant.findUnique({
    where: { slug: 'teknopark' }
  });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        slug: 'teknopark',
        name: 'Tekno Park A.Ş.',
        themeColor: '#4f46e5',
        activeModules: JSON.stringify(['ANNOUNCEMENTS', 'EMPLOYEES']),
        aiAssistantEnabled: true,
        allowGlobalAi: true
      }
    });
  }

  // 2. Find or Create Employees
  const employeesData = [
    { email: 'melis.yilmaz@teknopark.com', firstName: 'Melis', lastName: 'Yılmaz', department: 'Yazılım', title: 'Kıdemli Yazılım Geliştirici' },
    { email: 'ahmet.demir@teknopark.com', firstName: 'Ahmet', lastName: 'Demir', department: 'İK', title: 'İK Müdürü' },
    { email: 'can.oz@teknopark.com', firstName: 'Can', lastName: 'Öz', department: 'Teknik', title: 'Sistem Yöneticisi' },
    { email: 'selin.ak@teknopark.com', firstName: 'Selin', lastName: 'Ak', department: 'Pazarlama', title: 'Pazarlama Uzmanı' },
  ];

  for (const emp of employeesData) {
    const existing = await prisma.employee.findUnique({ where: { email: emp.email } });
    if (!existing) {
      await prisma.employee.create({
        data: {
          ...emp,
          tenantId: tenant.id,
          employmentStatus: 'ACTIVE',
          hireDate: new Date()
        }
      });
      
      // Create User for them
      await prisma.user.create({
        data: {
          username: emp.email.split('@')[0],
          email: emp.email,
          passwordHash: '$2a$10$xX...', // dummy
          firstName: emp.firstName,
          lastName: emp.lastName,
          role: emp.department === 'İK' ? 'COMPANY_ADMIN' : 'EMPLOYEE',
          tenantId: tenant.id
        }
      });
    }
  }

    { email: 'melis.yilmaz@teknopark.com', firstName: 'Melis', lastName: 'Yılmaz', department: 'Yazılım', title: 'Kıdemli Yazılım Geliştirici' },
  const ahmetUser = await prisma.user.findUnique({ where: { email: 'ahmet.demir@teknopark.com' } });

  // 3. Create Announcements
  const announcements = [
    {
      title: 'YAZ SEZONU ÇALIŞMA SAATLERİ GÜNCELLEMESİ',
      content: 'Değerli çalışma arkadaşlarımız, 1 Haziran itibariyle yaz mesaisi uygulamasına geçilecektir. Mesai saatlerimiz 08:30 - 17:30 olarak güncellenmiştir.',
      category: 'GENERAL',
      priority: 'NORMAL',
      status: 'PUBLISHED',
      isPinned: true,
      authorId: ahmetUser?.id
    },
    {
      title: 'TEKNOPARK BAHAR ŞENLİĞİ DUYURUSU',
      content: 'Geleneksel bahar şenliğimiz bu yıl 20 Mayıs\'ta kampüs bahçesinde gerçekleşecektir. Tüm personelimiz davetlidir.',
      category: 'CELEBRATION',
      priority: 'NORMAL',
      status: 'PUBLISHED',
      authorId: ahmetUser?.id
    },
    {
      title: 'ACİL: SUNUCU BAKIM ÇALIŞMASI',
      content: 'Bu gece 02:00 - 04:00 saatleri arasında ana sunucularda kritik bakım yapılacaktır. Erişim kesintisi yaşanabilir.',
      category: 'TECHNICAL',
      priority: 'URGENT',
      status: 'PUBLISHED',
      authorId: ahmetUser?.id
    }
  ];

  for (const ann of announcements) {
    const created = await prisma.announcement.create({
      data: {
        ...ann,
        tenantId: tenant.id,
        number: `HIPO-${Math.floor(Math.random() * 1000000)}`,
        publishDate: new Date()
      }
    });

    // Add some logs (reads)
    if (melisUser) {
      await prisma.announcementLog.create({
        data: {
          announcementId: created.id,
          userId: melisUser.id,
          readAt: new Date(),
          durationSeconds: 15
        }
      });
      
      // Melis likes it
      await prisma.announcementLike.create({
        data: {
          announcementId: created.id,
          userId: melisUser.id
        }
      });

      // Melis comments
      await prisma.announcementComment.create({
        data: {
          announcementId: created.id,
          userId: melisUser.id,
          content: 'Harika bir haber, sabırsızlıkla bekliyoruz!'
        }
      });
    }
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());
