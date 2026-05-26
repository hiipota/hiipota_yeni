const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find or Create Teknopark Tenant
  let tenant = await prisma.tenant.findFirst({ where: { slug: 'teknopark' } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Teknopark A.Ş.',
        slug: 'teknopark',
        activeModules: JSON.stringify(['expense', 'employees', 'dashboard']),
      }
    });
  }

  // Create Melis Yılmaz
  const melis = await prisma.employee.upsert({
    where: { email: 'melis.yilmaz@teknopark.com' },
    update: {},
    create: {
      firstName: 'Melis',
      lastName: 'Yılmaz',
      email: 'melis.yilmaz@teknopark.com',
      department: 'Yazılım Geliştirme',
      title: 'Kıdemli Yazılım Mühendisi',
      tenantId: tenant.id,
      systemCode: 1001,
    }
  });

  // Additional Personnel
  const personnel = [
    { firstName: 'Can', lastName: 'Demir', email: 'can.demir@teknopark.com', title: 'Proje Müdürü', dept: 'Yönetim' },
    { firstName: 'Zeynep', lastName: 'Kaya', email: 'zeynep.kaya@teknopark.com', title: 'Muhasebe Uzmanı', dept: 'Finans' },
    { firstName: 'Mert', lastName: 'Öztürk', email: 'mert.ozturk@teknopark.com', title: 'Saha Mühendisi', dept: 'Operasyon' }
  ];

  for (const p of personnel) {
    await prisma.employee.upsert({
      where: { email: p.email },
      update: {},
      create: {
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        department: p.dept,
        title: p.title,
        tenantId: tenant.id,
      }
    });
  }

  // Create Projects
  const projects = [
    { id: 'PRJ-2024-001', name: 'Akıllı Şehir Platformu' },
    { id: 'PRJ-2024-002', name: 'Enerji Takip Sistemi' },
    { id: 'INTERNAL', name: 'İç Operasyonlar' }
  ];

  // Expense Limits
  const limits = [
    { category: 'YEMEK', limitAmount: 500, period: 'DAILY' },
    { category: 'KONAKLAMA', limitAmount: 3000, period: 'DAILY' },
    { category: 'ULASIM', limitAmount: 5000, period: 'MONTHLY' }
  ];

  for (const limit of limits) {
    await prisma.expenseLimit.upsert({
      where: {
        tenantId_category_period: {
          tenantId: tenant.id,
          category: limit.category,
          period: limit.period
        }
      },
      update: { limitAmount: limit.limitAmount },
      create: {
        ...limit,
        tenantId: tenant.id
      }
    });
  }

  // Default Email Templates
  const templates = [
    { 
      type: 'REQUEST_CREATED', 
      subject: 'Yeni Masraf Talebi: [TITLE]', 
      body: 'Sayın [MANAGER_NAME], [EMPLOYEE_NAME] tarafından [AMOUNT] [CURRENCY] tutarında yeni bir masraf talebi oluşturulmuştur. Onayınız beklenmektedir.' 
    },
    { 
      type: 'REQUEST_APPROVED', 
      subject: 'Masraf Talebiniz Onaylandı: [TITLE]', 
      body: 'Sayın [EMPLOYEE_NAME], [TITLE] başlıklı masraf talebiniz yöneticiniz tarafından onaylanmıştır. Ödeme süreci başlatılmıştır.' 
    },
    { 
      type: 'REQUEST_REJECTED', 
      subject: 'Masraf Talebi Hakkında: [TITLE]', 
      body: 'Sayın [EMPLOYEE_NAME], [TITLE] başlıklı masraf talebiniz maalesef reddedilmiştir. Gerekçe: [REASON]' 
    }
  ];

  for (const template of templates) {
    await prisma.expenseMailTemplate.upsert({
      where: {
        tenantId_type: {
          tenantId: tenant.id,
          type: template.type
        }
      },
      update: template,
      create: {
        ...template,
        tenantId: tenant.id
      }
    });
  }

  // Realistic Expenses
  const expenses = [
    // --- İSTANBUL AĞIRLIKLI ---
    { 
      title: 'Müşteri Yemeği - Beşiktaş (Sunset Grill)', 
      amount: 4250.00, 
      category: 'YEMEK', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-001', 
      budgetCode: 'BDG-01',
      status: 'APPROVED',
      paymentStatus: 'PAID',
      paidAt: new Date(),
      expenseDate: new Date(Date.now() - 86400000 * 2),
      latitude: 41.0422,
      longitude: 29.0073
    },
    { 
      title: 'Taksi - Şişli/Levent Arası', 
      amount: 350.00, 
      category: 'ULASIM', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-001', 
      budgetCode: 'BDG-01',
      status: 'APPROVED',
      paymentStatus: 'PAID',
      paidAt: new Date(),
      expenseDate: new Date(Date.now() - 86400000 * 5),
      latitude: 41.0606,
      longitude: 28.9877
    },
    { 
      title: 'Ekip Yemeği - Kadıköy Moda', 
      amount: 5800.00, 
      category: 'YEMEK', 
      employeeId: melis.id, 
      projectId: 'INTERNAL', 
      budgetCode: 'BDG-03',
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      expenseDate: new Date(Date.now() - 86400000 * 1),
      latitude: 40.9910,
      longitude: 29.0270
    },
    { 
      title: 'Aylık Otopark Aboneliği - Ataşehir Ofis', 
      amount: 2500.00, 
      category: 'ULASIM', 
      employeeId: melis.id, 
      projectId: 'INTERNAL', 
      budgetCode: 'BDG-03',
      status: 'APPROVED',
      paymentStatus: 'UNPAID',
      expenseDate: new Date(),
      latitude: 40.9847,
      longitude: 29.1067
    },
    { 
      title: 'Yabancı Müşteri Ağırlama - Sarıyer Boğaz', 
      amount: 12500.00, 
      category: 'YEMEK', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-002', 
      budgetCode: 'BDG-02',
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      expenseDate: new Date(Date.now() - 86400000 * 3),
      latitude: 41.1667,
      longitude: 29.0500
    },
    { 
      title: 'Havaalanı Transfer - Sabiha Gökçen (VIP)', 
      amount: 1850.00, 
      category: 'ULASIM', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-002', 
      budgetCode: 'BDG-02',
      status: 'APPROVED',
      paymentStatus: 'PAID',
      paidAt: new Date(Date.now() - 86400000 * 1),
      expenseDate: new Date(Date.now() - 86400000 * 4),
      latitude: 40.9000,
      longitude: 29.2833
    },
    { 
      title: 'Proje Toplantısı İkram - Maslak Plaza', 
      amount: 950.00, 
      category: 'YEMEK', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-001', 
      budgetCode: 'BDG-01',
      status: 'APPROVED',
      paymentStatus: 'UNPAID',
      expenseDate: new Date(Date.now() - 86400000 * 2),
      latitude: 41.1127,
      longitude: 29.0224
    },
    { 
      title: 'Metrobüs ve Marmaray Ulaşım Giderleri - İstanbul', 
      amount: 450.00, 
      category: 'ULASIM', 
      employeeId: melis.id, 
      projectId: 'INTERNAL', 
      budgetCode: 'BDG-03',
      status: 'APPROVED',
      paymentStatus: 'PAID',
      paidAt: new Date(),
      expenseDate: new Date(Date.now() - 86400000 * 7),
      latitude: 41.0182,
      longitude: 28.9744
    },

    // --- ANADOLU (2 Adet) ---
    { 
      title: 'Şantiye Ziyareti Konaklama - Ankara (2 Gece)', 
      amount: 5400.00, 
      category: 'KONAKLAMA', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-002', 
      budgetCode: 'BDG-02',
      status: 'APPROVED',
      paymentStatus: 'PAID',
      paidAt: new Date(),
      expenseDate: new Date(Date.now() - 86400000 * 10),
      latitude: 39.9208,
      longitude: 32.8541
    },
    { 
      title: 'Saha Denetimi Araç Kiralama - Kayseri', 
      amount: 3200.00, 
      category: 'ULASIM', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-002', 
      budgetCode: 'BDG-02',
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      expenseDate: new Date(Date.now() - 86400000 * 1),
      latitude: 38.7205,
      longitude: 35.4826
    },

    // --- YURTDIŞI (EUR/USD) (2 Adet) ---
    { 
      title: 'Teknoloji Fuarı Konaklama - Berlin (450 EUR)', 
      amount: 15750.00, 
      category: 'KONAKLAMA', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-001', 
      budgetCode: 'BDG-01',
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      expenseDate: new Date(Date.now() - 86400000 * 3),
      latitude: 52.5200,
      longitude: 13.4050
    },
    { 
      title: 'Müşteri İş Yemeği - San Francisco (350 USD)', 
      amount: 11250.00, 
      category: 'YEMEK', 
      employeeId: melis.id, 
      projectId: 'PRJ-2024-001', 
      budgetCode: 'BDG-01',
      status: 'APPROVED',
      paymentStatus: 'PAID',
      paidAt: new Date(),
      expenseDate: new Date(Date.now() - 86400000 * 6),
      latitude: 37.7749,
      longitude: -122.4194
    }
  ];

  for (const expense of expenses) {
    await prisma.expense.create({
      data: {
        ...expense,
        tenantId: tenant.id,
        receiptUrl: 'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=500'
      }
    });
  }

  console.log('Expense test data seeded successfully.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
