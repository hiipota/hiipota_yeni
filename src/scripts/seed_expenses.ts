import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmome3lpy0000mww1hv24hi5u'; // Tekno Park
  
  // Fetch real employees for this tenant
  const dbEmployees = await prisma.employee.findMany({
    where: { tenantId }
  });

  if (dbEmployees.length === 0) {
    console.error('No employees found for Tekno Park. Please create some first.');
    return;
  }

  const categories = ['MEAL', 'TRAVEL', 'ACCOMMODATION', 'FUEL', 'OFFICE', 'OTHER'];
  const statuses = ['APPROVED', 'PENDING', 'REJECTED'];

  const istanbulLocations = [
    { name: 'Maslak Plaza Öğle Yemeği', lat: 41.1127, lng: 29.0224, address: 'Maslak, Sarıyer, İstanbul' },
    { name: 'Beşiktaş Taksi Ücreti', lat: 41.0422, lng: 29.0073, address: 'Beşiktaş, İstanbul' },
    { name: 'Kadıköy Müşteri Toplantısı Kahve', lat: 40.9910, lng: 29.0270, address: 'Kadıköy, İstanbul' },
    { name: 'Şişli Ofis Malzemeleri', lat: 41.0606, lng: 28.9877, address: 'Şişli, İstanbul' },
    { name: 'Üsküdar Vapur ve Ulaşım', lat: 41.0267, lng: 29.0150, address: 'Üsküdar, İstanbul' },
    { name: 'Bakırköy Yemek Harcaması', lat: 40.9780, lng: 28.8710, address: 'Bakırköy, İstanbul' },
    { name: 'Levent İş Yemeği', lat: 41.0825, lng: 29.0111, address: 'Levent, Beşiktaş, İstanbul' },
    { name: 'Ataşehir Yakıt Alımı', lat: 40.9847, lng: 29.1067, address: 'Ataşehir, İstanbul' },
    { name: 'Eminönü Kırtasiye Alımı', lat: 41.0182, lng: 28.9744, address: 'Eminönü, Fatih, İstanbul' },
    { name: 'Zeytinburnu Lojistik Ödemesi', lat: 40.9914, lng: 28.8961, address: 'Zeytinburnu, İstanbul' },
    { name: 'Maltepe Eğitim Salonu Kirası', lat: 40.9200, lng: 29.1300, address: 'Maltepe, İstanbul' },
    { name: 'Kartal Araç Kiralama', lat: 40.8884, lng: 29.1857, address: 'Kartal, İstanbul' },
    { name: 'Beyoğlu Konaklama', lat: 41.0370, lng: 28.9747, address: 'Beyoğlu, İstanbul' },
    { name: 'Sarıyer Balık Restoranı (Müşteri)', lat: 41.1667, lng: 29.0500, address: 'Sarıyer, İstanbul' },
    { name: 'Etiler Cafe Ödemesi', lat: 41.0850, lng: 29.0350, address: 'Etiler, İstanbul' },
    { name: 'Florya Akşam Yemeği', lat: 40.9667, lng: 28.7833, address: 'Florya, İstanbul' },
    { name: 'Pendik Teknopark Ofis Gideri', lat: 40.9000, lng: 29.2833, address: 'Pendik, İstanbul' },
    { name: 'Tuzla Tersane Ziyareti Ulaşım', lat: 40.8500, lng: 29.3000, address: 'Tuzla, İstanbul' },
    { name: 'Beylikdüzü Fuar Katılımı', lat: 41.0000, lng: 28.6333, address: 'Beylikdüzü, İstanbul' },
    { name: 'Avcılar Market Alışverişi', lat: 40.9833, lng: 28.7167, address: 'Avcılar, İstanbul' },
    { name: 'Kağıthane Kargo Ücreti', lat: 41.0833, lng: 28.9667, address: 'Kağıthane, İstanbul' },
    { name: 'Eyüp Pierre Loti Toplantı', lat: 41.0500, lng: 28.9333, address: 'Eyüp, İstanbul' },
    { name: 'Gaziosmanpaşa Baskı Gideri', lat: 41.0667, lng: 28.9000, address: 'Gaziosmanpaşa, İstanbul' },
    { name: 'Bağcılar Donanım Alımı', lat: 41.0333, lng: 28.8333, address: 'Bağcılar, İstanbul' },
    { name: 'Güngören Temizlik Malzemesi', lat: 41.0167, lng: 28.8833, address: 'Güngören, İstanbul' }
  ];

  const anatoliaLocations = [
    { name: 'Ankara Çankaya Konaklama', lat: 39.9208, lng: 32.8541, address: 'Çankaya, Ankara' },
    { name: 'İzmir Konak Akşam Yemeği', lat: 38.4192, lng: 27.1287, address: 'Konak, İzmir' },
    { name: 'Bursa Nilüfer Yakıt Gideri', lat: 40.2167, lng: 28.9500, address: 'Nilüfer, Bursa' }
  ];

  const abroadLocations = [
    { name: 'Berlin Teknoloji Konferansı', lat: 52.5200, lng: 13.4050, address: 'Mitte, Berlin, Almanya', currency: 'EUR', amount: 450 },
    { name: 'New York İş Seyahati', lat: 40.7128, lng: -74.0060, address: 'Manhattan, NY, ABD', currency: 'USD', amount: 1250 }
  ];

  console.log('Seeding expenses...');

  // Delete old expenses for this tenant to keep it clean
  await prisma.expense.deleteMany({ where: { tenantId } });

  // 1. Istanbul Expenses (25)
  for (let i = 0; i < istanbulLocations.length; i++) {
    const loc = istanbulLocations[i];
    const emp = dbEmployees[Math.floor(Math.random() * dbEmployees.length)];
    await prisma.expense.create({
      data: {
        tenantId,
        employeeId: emp.id,
        title: loc.name,
        amount: Math.floor(Math.random() * 1500) + 200,
        currency: 'TRY',
        category: categories[Math.floor(Math.random() * categories.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        expenseDate: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000),
        latitude: loc.lat,
        longitude: loc.lng,
      }
    });
  }

  // 2. Anatolia Expenses (3)
  for (let i = 0; i < anatoliaLocations.length; i++) {
    const loc = anatoliaLocations[i];
    const emp = dbEmployees[Math.floor(Math.random() * dbEmployees.length)];
    await prisma.expense.create({
      data: {
        tenantId,
        employeeId: emp.id,
        title: loc.name,
        amount: Math.floor(Math.random() * 3000) + 1000,
        currency: 'TRY',
        category: categories[Math.floor(Math.random() * categories.length)],
        status: 'APPROVED',
        expenseDate: new Date(Date.now() - Math.floor(Math.random() * 15) * 24 * 60 * 60 * 1000),
        latitude: loc.lat,
        longitude: loc.lng,
      }
    });
  }

  // 3. Abroad Expenses (2)
  for (let i = 0; i < abroadLocations.length; i++) {
    const loc = abroadLocations[i];
    const emp = dbEmployees[Math.floor(Math.random() * dbEmployees.length)];
    await prisma.expense.create({
      data: {
        tenantId,
        employeeId: emp.id,
        title: loc.name,
        amount: loc.amount,
        currency: loc.currency || 'TRY',
        category: 'TRAVEL',
        status: 'APPROVED',
        expenseDate: new Date(Date.now() - Math.floor(Math.random() * 60) * 24 * 60 * 60 * 1000),
        latitude: loc.lat,
        longitude: loc.lng,
      }
    });
  }

  console.log('Seeding complete. 30 expenses created for Tekno Park.');
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
