
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // Cleanup existing fleet data to avoid unique constraint errors
  await (prisma as any).vehicleFuelLog.deleteMany();
  await (prisma as any).vehicleTollLog.deleteMany();
  await (prisma as any).vehicleDamageLog.deleteMany();
  await (prisma as any).vehicleFineLog.deleteMany();
  await (prisma as any).vehicleTireLog.deleteMany();
  await (prisma as any).vehicleFuelCard.deleteMany();
  await prisma.vehicleDetail.deleteMany();
  await prisma.asset.deleteMany({ where: { vehicleDetail: { isNot: null } } });
  await (prisma as any).fleetMailTemplate.deleteMany();
  await (prisma as any).fleetSettings.deleteMany();
  await (prisma as any).fuelIntegrationLog.deleteMany();

  // Find or create Melis Yılmaz
  let melis = await prisma.employee.findFirst({
    where: { email: 'melis.yilmaz@teknopark.com.tr' }
  });

  if (!melis) {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) return;
    
    melis = await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        firstName: 'Melis',
        lastName: 'Yılmaz',
        email: 'melis.yilmaz@teknopark.com.tr',
        department: 'Teknopark Yönetimi',
        title: 'Operasyon Koordinatörü',
        employmentStatus: 'ACTIVE',
      }
    });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: melis.tenantId }
  });

  if (!tenant) return;

  // 1. Create Fleet Settings
  await (prisma as any).fleetSettings.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      aiAnalysisEnabled: true,
      reminderDays: 15,
      fuelAlertKm: 1000
    }
  });

  // 2. Create Default Mail Templates
  const mailTemplates = [
    {
      type: 'SERVICE_REMINDER',
      subject: 'Araç Bakım Hatırlatması: {{PLATE}}',
      body: 'Sayın {{NAME}}, {{PLATE}} plakalı aracınızın periyodik bakım zamanı gelmiştir. Lütfen en kısa sürede yetkili servise başvurunuz.'
    },
    {
      type: 'INSURANCE_EXPIRY',
      subject: 'Sigorta Yenileme Uyarısı: {{PLATE}}',
      body: '{{PLATE}} plakalı aracınızın trafik sigortası {{DATE}} tarihinde sona erecektir. Yenileme işlemleri için muhasebe birimi ile iletişime geçiniz.'
    },
    {
      type: 'LEASE_EXPIRY',
      subject: 'Kiralama Sözleşme Sonu: {{PLATE}}',
      body: '{{PLATE}} plakalı aracınızın kiralama sözleşmesi {{DATE}} tarihinde bitecektir. İade veya yenileme süreci başlatılmıştır.'
    },
    {
      type: 'FINE_NOTIFICATION',
      subject: 'Yeni Trafik Cezası Kaydı: {{PLATE}}',
      body: '{{PLATE}} plakalı aracınıza ait {{DATE}} tarihli yeni bir trafik cezası sisteme işlenmiştir. Detaylar için panelinizi kontrol ediniz.'
    }
  ];

  for (const tpl of mailTemplates) {
    await (prisma as any).fleetMailTemplate.upsert({
      where: { tenantId_type: { tenantId: tenant.id, type: tpl.type } },
      update: {},
      create: {
        tenantId: tenant.id,
        type: tpl.type,
        subject: tpl.subject,
        body: tpl.body,
        isActive: true
      }
    });
  }

  // 3. Create realistic vehicles
  const vehicles = [
    { 
      name: 'BMW 320i - Melis Yılmaz', 
      plate: '34 MEL 123', 
      brand: 'BMW', 
      model: '320i', 
      employeeId: melis.id,
      category: 'Binek Araç',
      status: 'AVAILABLE'
    },
    { 
      name: 'Fiat Doblo - Lojistik', 
      plate: '34 LOG 999', 
      brand: 'Fiat', 
      model: 'Doblo', 
      category: 'Ticari Araç',
      status: 'IN_USE'
    }
  ];

  for (const v of vehicles) {
    const asset = await prisma.asset.create({
      data: {
        tenantId: tenant.id,
        name: v.name,
        brand: v.brand,
        model: v.model,
        category: v.category,
        status: v.status,
        employeeId: v.employeeId,
        vehicleDetail: {
          create: {
            plate: v.plate,
            motorNumber: 'MTR-882299',
            chassisNumber: 'CHS-11223344',
            modelYear: '2023',
            insuranceStatus: 'ÖDENDİ',
            kaskoStatus: 'ÖDENDİ',
            inspectionStatus: 'ÖDENDİ',
            taxStatus: 'ÖDENDİ',
            leaseStatus: 'AKTİF',
            leaseEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365), // 1 year later
            riskLevel: 'LOW',
            currentKm: 12500,
            lastServiceDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30), // 30 days ago
            nextServiceDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60), // 60 days later
          }
        }
      },
      include: { vehicleDetail: true }
    });

    // Add some logs for the first vehicle
    if (v.plate === '34 MEL 123') {
      const vDetailId = asset.vehicleDetail!.id;
      
      // Fuel Logs
      await (prisma as any).vehicleFuelLog.createMany({
        data: [
          { vehicleDetailId: vDetailId, kmReading: 12000, fuelAmount: 45, fuelPrice: 42.5, totalCost: 1912.5, employeeId: melis.id },
          { vehicleDetailId: vDetailId, kmReading: 12450, fuelAmount: 40, fuelPrice: 43.2, totalCost: 1728, employeeId: melis.id }
        ]
      });

      // Toll Logs
      await (prisma as any).vehicleTollLog.createMany({
        data: [
          { vehicleDetailId: vDetailId, location: 'Osmangazi Köprüsü', cost: 350, costCenter: 'Pazarlama' },
          { vehicleDetailId: vDetailId, location: 'Yavuz Sultan Selim Köprüsü', cost: 50, costCenter: 'Pazarlama' }
        ]
      });

      // Tire Log
      await (prisma as any).vehicleTireLog.create({
        data: {
          vehicleDetailId: vDetailId,
          type: 'WINTER',
          status: 'IN_STORAGE',
          storageLocation: 'Ataşehir Şube - Raf B4',
          condition: 'İyi'
        }
      });
      
      await (prisma as any).vehicleTireLog.create({
        data: {
          vehicleDetailId: vDetailId,
          type: 'SUMMER',
          status: 'ON_VEHICLE',
          condition: 'Yeni'
        }
      });

      // Fine Log
      await (prisma as any).vehicleFineLog.create({
        data: {
          vehicleDetailId: vDetailId,
          type: 'Hız Sınırı İhlali',
          amount: 951,
          employeeId: melis.id,
          isPaid: false
        }
      });

      // Fuel Card
      await (prisma as any).vehicleFuelCard.create({
        data: {
          vehicleDetailId: vDetailId,
          provider: 'Shell',
          cardNumber: '7000123456789012',
          isActive: true
        }
      });
    }
  }

  console.log('Filo yönetim verileri başarıyla yüklendi.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
