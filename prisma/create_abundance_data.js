
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Onay Bekleyen İş Yükü Oluşturuluyor (Bolluk Operasyonu V3)...');

  const companies = [
    { slug: 'teknopark' },
    { slug: 'global-lojistik' },
    { slug: 'arge-muh' },
    { slug: 'akdeniz-enerji' },
    { slug: 'sehir-hastanesi' },
  ];

  const leaveTypesData = [
    { name: 'Yıllık İzin', code: 'ANNUAL' },
    { name: 'Mazeret İzni', code: 'EXCUSE' },
    { name: 'Hastalık İzni', code: 'SICK' },
  ];

  const expenseCats = ['Ulaşım', 'Yemek', 'Konaklama', 'Ofis Malzemeleri', 'Eğitim'];

  for (const company of companies) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: company.slug } });
    if (!tenant) continue;

    console.log(`📦 ${tenant.name} için yoğun onay trafiği oluşturuluyor...`);

    // Her şirket için İzin Tiplerini oluştur/bul
    const createdLeaveTypes = [];
    for (const lt of leaveTypesData) {
      let type = await prisma.leaveType.findFirst({
        where: { tenantId: tenant.id, code: lt.code }
      });
      if (!type) {
        type = await prisma.leaveType.create({
          data: { tenantId: tenant.id, name: lt.name, code: lt.code, isActive: true }
        });
      }
      createdLeaveTypes.push(type);
    }

    // Personelleri (yöneticisi olanları) alalım
    const staff = await prisma.employee.findMany({
      where: { 
        tenantId: tenant.id,
        reportingManagerId: { not: null }
      }
    });

    for (const emp of staff) {
      // Her personel için 3 Bekleyen İzin
      for (let j = 0; j < 3; j++) {
        const lt = createdLeaveTypes[j % createdLeaveTypes.length];
        await prisma.leaveRequest.create({
          data: {
            tenantId: tenant.id,
            employeeId: emp.id,
            leaveTypeId: lt.id,
            leaveTypeCode: lt.code,
            startDate: new Date(Date.now() + ((j + 1) * 86400000 * 5)),
            endDate: new Date(Date.now() + ((j + 1) * 86400000 * 7)),
            workingDays: 2,
            status: 'PENDING',
            reason: `Personel ${emp.firstName} tarafından oluşturulan ${lt.name} talebi.`,
          }
        });
      }

      // Her personel için 3 Bekleyen Masraf
      for (let k = 1; k <= 3; k++) {
        const cat = expenseCats[Math.floor(Math.random() * expenseCats.length)];
        await prisma.expense.create({
          data: {
            tenantId: tenant.id,
            employeeId: emp.id,
            title: `${cat} Harcaması - ${emp.firstName} ${emp.lastName}`,
            amount: 500 + (Math.random() * 5000),
            currency: 'TRY',
            category: cat,
            status: 'PENDING',
            expenseDate: new Date(),
          }
        });
      }
    }

    console.log(`- ${tenant.name} için yüzlerce onay kaydı eklendi.`);
  }

  console.log('✅ İşlem Tamamlandı! Onay Bekleyenler listesi artık dopdolu.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
