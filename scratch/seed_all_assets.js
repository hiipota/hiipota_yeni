const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding assets for all companies...');
  
  await prisma.assetAssignment.deleteMany({});
  await prisma.asset.deleteMany({});
  await prisma.vehicleDetail.deleteMany({});
  
  const tenants = await prisma.tenant.findMany({
    include: { employees: true }
  });

  const categories = [
    { name: 'Laptop', names: ['MacBook Pro 16"', 'MacBook Air M2', 'Dell XPS 15', 'Lenovo ThinkPad X1', 'HP Spectre x360'], icon: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853' },
    { name: 'Telefon', names: ['iPhone 15 Pro', 'Samsung Galaxy S24 Ultra', 'Google Pixel 8', 'iPhone 14', 'Xiaomi 13 Pro'], icon: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9' },
    { name: 'Tablet', names: ['iPad Pro 12.9"', 'Samsung Galaxy Tab S9', 'Microsoft Surface Pro 9', 'iPad Mini'], icon: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0' },
    { name: 'Monitör', names: ['Dell UltraSharp 27"', 'LG UltraFine 5K', 'Samsung Odyssey G7', 'ASUS ProArt 32"'], icon: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf' },
    { name: 'Araç', names: ['Tesla Model 3', 'BMW i4', 'Volkswagen ID.4', 'Audi Q4 e-tron'], icon: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf' }
  ];

  const statuses = ['AVAILABLE', 'ASSIGNED', 'UNDER_REPAIR', 'PERT'];
  const conditions = ['Yeni', 'İyi', 'Kullanılmış', 'Eski'];

  let totalSeeded = 0;

  for(const tenant of tenants) {
    const employees = tenant.employees;
    if(employees.length === 0) continue;
    
    const numAssets = 15 + Math.floor(Math.random() * 11);
    
    for(let i=0; i < numAssets; i++) {
      const cat = categories[Math.floor(Math.random() * categories.length)];
      const name = cat.names[Math.floor(Math.random() * cat.names.length)];
      
      const status = i < Math.floor(numAssets * 0.7) ? 'ASSIGNED' : statuses[Math.floor(Math.random() * statuses.length)];
      
      let emp = null;
      if (status === 'ASSIGNED') {
        emp = employees[Math.floor(Math.random() * employees.length)];
      }

      await prisma.asset.create({
        data: {
          tenantId: tenant.id,
          employeeId: emp?.id || null,
          name,
          category: cat.name,
          serialNumber: `SN-${tenant.slug.substring(0,3).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          status,
          condition: conditions[Math.floor(Math.random() * conditions.length)],
          images: JSON.stringify([cat.icon]),
          purchasePrice: Math.floor(Math.random() * 50000) + 1000,
          assignedAt: status === 'ASSIGNED' ? new Date() : null,
          pertReason: status === 'PERT' ? 'Ekran kırık, anakart arızalı' : null
        }
      });
      totalSeeded++;
    }
  }

  console.log(`Seeding completed! Seeded ${totalSeeded} assets across ${tenants.length} tenants.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
