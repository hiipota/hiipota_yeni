
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Onay Havuzu Test Datası Oluşturuluyor...');

  // 1. Şirket Bul (Teknopark)
  const teknopark = await prisma.tenant.findUnique({
    where: { slug: 'teknopark' }
  });

  if (!teknopark) {
    console.error('❌ Teknopark şirketi bulunamadı! Lütfen önce ana seedi çalıştırın.');
    return;
  }

  // 2. Personelleri Bul/Oluştur
  // Melis Yılmaz (Teknopark) - Genelde Talep Eden
  const melis = await prisma.employee.findUnique({
    where: { email: 'melis.yilmaz@teknopark.com' }
  });

  // Yönetici: Ahmet Demir (Ahmet Bey olsun)
  const ahmet = await prisma.employee.upsert({
    where: { email: 'ahmet.demir@teknopark.com' },
    update: {},
    create: {
      tenantId: teknopark.id,
      firstName: 'Ahmet',
      lastName: 'Demir',
      email: 'ahmet.demir@teknopark.com',
      department: 'Yönetim',
      title: 'Genel Müdür',
      employmentStatus: 'ACTIVE',
      systemCode: 999001
    }
  });

  // Diğer Personeller
  const personeller = [
    { name: 'Can', surname: 'Öztürk', email: 'can.ozturk@teknopark.com', dept: 'Yazılım' },
    { name: 'Selin', surname: 'Aydın', email: 'selin.aydin@teknopark.com', dept: 'Tasarım' },
    { name: 'Mert', surname: 'Kaya', email: 'mert.kaya@teknopark.com', dept: 'Pazarlama' },
  ];

  const empInstances = [];
  for (const p of personeller) {
    const emp = await prisma.employee.upsert({
      where: { email: p.email },
      update: {},
      create: {
        tenantId: teknopark.id,
        firstName: p.name,
        lastName: p.surname,
        email: p.email,
        department: p.dept,
        title: 'Uzman',
        employmentStatus: 'ACTIVE',
        systemCode: Math.floor(100000 + Math.random() * 800000)
      }
    });
    empInstances.push(emp);
  }

  // 3. İzin Talepleri Oluştur (Melis ve Diğerleri)
  const leaveTypes = await prisma.leaveType.findMany({ where: { tenantId: teknopark.id } });
  const annualLeave = leaveTypes.find(t => t.code === 'ANNUAL') || await prisma.leaveType.create({
    data: {
      tenantId: teknopark.id,
      name: 'Yıllık İzin',
      code: 'ANNUAL',
      isActive: true,
      requiresApproval: true
    }
  });

  if (melis) {
    await prisma.leaveRequest.create({
      data: {
        tenantId: teknopark.id,
        employeeId: melis.id,
        leaveTypeId: annualLeave.id,
        leaveTypeCode: annualLeave.code,
        startDate: new Date(Date.now() + 86400000 * 10),
        endDate: new Date(Date.now() + 86400000 * 15),
        workingDays: 5,
        status: 'PENDING',
        reason: 'Yaz tatili planı için yıllık izin talebi.',
        isCritical: true // Kritik İşaretli
      }
    });
  }

  // 4. Masraf Talepleri
  await prisma.expense.create({
    data: {
      tenantId: teknopark.id,
      employeeId: empInstances[0].id,
      title: 'Yazılım Konferansı Katılım Bedeli',
      amount: 4500,
      category: 'Eğitim',
      status: 'PENDING',
      isCritical: true
    }
  });

  await prisma.expense.create({
    data: {
      tenantId: teknopark.id,
      employeeId: empInstances[1].id,
      title: 'Adobe Creative Cloud Üyeliği',
      amount: 850,
      category: 'Yazılım',
      status: 'PENDING'
    }
  });

  // 5. Fazla Mesai Talepleri
  await prisma.overtimePreApproval.create({
    data: {
      tenantId: teknopark.id,
      employeeId: empInstances[2].id,
      requestedDate: new Date(),
      plannedStart: new Date(),
      plannedEnd: new Date(Date.now() + 3600000 * 4),
      plannedHours: 4,
      reason: 'Kampanya dönemi sosyal medya hazırlıkları.',
      status: 'PENDING'
    }
  });

  // 6. Standart Red Nedenleri
  const rejectionReasons = [
    { module: 'LEAVE', reason: 'Aynı dönemde çok fazla kişi izinde.' },
    { module: 'LEAVE', reason: 'Yetersiz izin bakiyesi.' },
    { module: 'EXPENSE', reason: 'Fatura/Fiş görseli okunmuyor.' },
    { module: 'EXPENSE', reason: 'Şirket harcama politikasına uygun değil.' },
    { module: 'OVERTIME', reason: 'Talep edilen saatler bütçe dışı.' }
  ];

  for (const r of rejectionReasons) {
    await prisma.standardRejectionReason.create({
      data: {
        tenantId: teknopark.id,
        module: r.module,
        reason: r.reason
      }
    });
  }

  console.log('✅ Onay Havuzu Test Datası Hazır!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
