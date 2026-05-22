import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('--- Özel Test Verisi Enjeksiyonu Başlatılıyor ---')

  // 1. Tenant bul (Teknopark Bilişim)
  let tenant = await prisma.tenant.findUnique({
    where: { slug: 'teknopark' }
  })

  if (!tenant) {
    console.log('Teknopark tenantı bulunamadı, oluşturuluyor...')
    tenant = await prisma.tenant.create({
      data: {
        name: 'TeknoPark Bilişim',
        slug: 'teknopark',
        maxEmployees: 100,
        activeModules: JSON.stringify(['HR', 'VISITOR', 'PROJECT', 'FLEET', 'LEAVE', 'EXPENSE', 'TICKET'])
      }
    })
  }

  const passwordHash = await bcrypt.hash('Demo123!', 10)

  // 2. Admin Kullanıcı bul/oluştur
  let adminUser = await prisma.user.findFirst({
    where: { tenantId: tenant.id, role: 'COMPANY_ADMIN' }
  })

  if (!adminUser) {
    adminUser = await prisma.user.create({
      data: {
        username: 'admin@teknopark.com',
        email: 'admin@teknopark.com',
        passwordHash,
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
        role: 'COMPANY_ADMIN',
        tenantId: tenant.id
      }
    })
  }

  // ---------------------------------------------------------
  // 1. HR PERSONEL: Melis Yılmaz
  // ---------------------------------------------------------
  console.log('1. Personel verisi ekleniyor...')
  const melisEmail = 'melis.yilmaz@teknopark.com'
  let melis = await prisma.employee.upsert({
    where: { email: melisEmail },
    update: {},
    create: {
      tenantId: tenant.id,
      firstName: 'Melis',
      lastName: 'Yılmaz',
      email: melisEmail,
      phone: '0532 111 22 33',
      department: 'Yazılım',
      title: 'Senior Software Engineer',
      employmentStatus: 'ACTIVE',
      gender: 'FEMALE',
      birthDate: new Date(1992, 4, 15),
      hireDate: new Date(2021, 0, 10),
      salary: 85000,
      contractType: 'TamZamanli'
    }
  })

  // Melis için User oluştur
  await prisma.user.upsert({
    where: { username: melisEmail },
    update: {},
    create: {
      username: melisEmail,
      email: melisEmail,
      passwordHash,
      role: 'EMPLOYEE',
      tenantId: tenant.id
    }
  })

  // ---------------------------------------------------------
  // 2. ZİYARETÇİ: Caner Demir
  // ---------------------------------------------------------
  console.log('2. Ziyaretçi verisi ekleniyor...')
  await prisma.visitor.create({
    data: {
      tenantId: tenant.id,
      fullName: 'Caner Demir',
      company: 'NetData Solutions',
      purpose: 'Proje Toplantısı',
      hostIdsJson: JSON.stringify([melis.id]),
      targetDepartment: 'Yazılım',
      status: 'INSIDE',
      checkIn: new Date(),
      phone: '0544 555 66 77'
    }
  })

  // ---------------------------------------------------------
  // 3. PROJE: E-Ticaret Mobil Uygulama
  // ---------------------------------------------------------
  console.log('3. Proje verisi ekleniyor...')
  const proje = await prisma.proje.create({
    data: {
      sirket_id: tenant.id,
      proje_adi: 'E-Ticaret Mobil Uygulama',
      aciklama: 'React Native ile geliştirilen yeni nesil alışveriş uygulaması.',
      durum: 'Aktif',
      baslangic_tarihi: new Date(),
      olusturucu_id: adminUser.id
    }
  })

  // ---------------------------------------------------------
  // 4. GÖREV: Ana Sayfa Tasarımı
  // ---------------------------------------------------------
  console.log('4. Görev verisi ekleniyor...')
  await prisma.gorev.create({
    data: {
      proje_id: proje.id,
      gorev_adi: 'Ana Sayfa Tasarımı',
      aciklama: 'Kullanıcı dostu, modern bir ana sayfa arayüz tasarımı (Figma).',
      durum: 'Yapılacak',
      oncelik: 'Yüksek',
      olusturan_id: adminUser.id,
      baslangic_tarihi: new Date(),
      bitis_tarihi: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 gün sonra
      tamamlanma_orani: 0
    }
  })

  // ---------------------------------------------------------
  // 5. FLEET (ARAÇ): 34 ABC 123
  // ---------------------------------------------------------
  console.log('5. Araç verisi ekleniyor...')
  const vehicleAsset = await prisma.asset.create({
    data: {
      tenantId: tenant.id,
      name: 'Tesla Model Y',
      category: 'Araç',
      serialNumber: 'VIN-TESLA-123456789',
      status: 'AVAILABLE'
    }
  })

  await prisma.vehicleDetail.create({
    data: {
      assetId: vehicleAsset.id,
      plate: '34 ABC 123',
      primaryStatus: 'ÖDENDİ',
      legalStatus: 'UYUMLU',
      vehicleType: 'Binek',
      ownershipType: 'Şirket',
      modelYear: '2024',
      inspectionDate: new Date(2024, 0, 1),
      inspectionEnd: new Date(2026, 0, 1),
      riskLevel: 'LOW'
    }
  })

  // ---------------------------------------------------------
  // 6. İZİN TALEBİ: Yıllık İzin
  // ---------------------------------------------------------
  console.log('6. İzin verisi ekleniyor...')
  // İzin tipi bul veya oluştur
  let leaveType = await prisma.leaveType.findFirst({
    where: { tenantId: tenant.id, code: 'ANNUAL' }
  })

  if (!leaveType) {
    leaveType = await prisma.leaveType.create({
      data: {
        tenantId: tenant.id,
        name: 'Yıllık İzin',
        code: 'ANNUAL',
        isActive: true,
        requiresApproval: true
      }
    })
  }

  await prisma.leaveRequest.create({
    data: {
      tenantId: tenant.id,
      employeeId: melis.id,
      leaveTypeId: leaveType.id,
      leaveTypeCode: 'ANNUAL',
      startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 gün sonra
      endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),   // 15 gün sonra
      workingDays: 5,
      status: 'PENDING',
      reason: 'Aile ziyareti ve dinlenme.'
    }
  })

  // ---------------------------------------------------------
  // 7. MASRAF: Müşteri Öğle Yemeği
  // ---------------------------------------------------------
  console.log('7. Masraf verisi ekleniyor...')
  await prisma.expense.create({
    data: {
      tenantId: tenant.id,
      employeeId: melis.id,
      title: 'Müşteri Öğle Yemeği - NetData Toplantısı',
      amount: 1250.50,
      currency: 'TRY',
      category: 'Yemek',
      status: 'PENDING'
    }
  })

  // ---------------------------------------------------------
  // 8. DESTEK TALEBİ (TICKET): VPN Bağlantı Sorunu
  // ---------------------------------------------------------
  console.log('8. Destek talebi verisi ekleniyor...')
  // Şablon bul veya oluştur
  let ticketTemplate = await prisma.ticketTemplate.findFirst({
    where: { tenantId: tenant.id, category: 'IT' }
  })

  if (!ticketTemplate) {
    ticketTemplate = await prisma.ticketTemplate.create({
      data: {
        tenantId: tenant.id,
        name: 'IT Destek Talebi',
        description: 'Teknik sorunlar için talep oluşturun.',
        category: 'IT'
      }
    })
  }

  await prisma.ticket.create({
    data: {
      tenantId: tenant.id,
      templateId: ticketTemplate.id,
      requesterId: adminUser.id,
      subject: 'VPN Bağlantı Sorunu',
      description: 'Ofis dışından VPN bağlantısı sağlanırken "Authentication Failed" hatası alınıyor.',
      priority: 'HIGH',
      status: 'OPEN'
    }
  })

  console.log('\n--- Test Verileri Başarıyla Eklendi ---')
  console.log('Eklenen Veri Özeti:')
  console.log('- 1 Personel (Melis Yılmaz)')
  console.log('- 1 Ziyaretçi (Caner Demir)')
  console.log('- 1 Proje (E-Ticaret)')
  console.log('- 1 Görev (Ana Sayfa Tasarımı)')
  console.log('- 1 Araç (34 ABC 123)')
  console.log('- 1 İzin Talebi (Bekliyor)')
  console.log('- 1 Masraf Kaydı (Bekliyor)')
  console.log('- 1 Destek Talebi (Açık)')
}

main()
  .catch((e) => {
    console.error('Hata oluştu:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
