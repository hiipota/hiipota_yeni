const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  "İkinci El Eşya",
  "Araç",
  "Kiralık Ev",
  "Satılık Ev",
  "Satılık Araba",
  "Gıda Ürünleri",
  "Elektronik",
  "Çocuk & Bebek",
  "Hizmet",
  "Etkinlik & Bilet",
  "Ücretsiz Verilecekler",
  "Yardımlaşma",
  "Diğer"
];

const DEFAULT_BANNED_WORDS = [
  "küfür1", // Gerçek küfürler yerine sembolik eklemeler
  "hakaret",
  "dolandırıcı",
  "yasadışı",
  "sahte",
  "uyuşturucu",
  "silah"
];

async function main() {
  console.log('Seeding Marketplace default data...');

  // 1. Seed Categories
  for (const name of DEFAULT_CATEGORIES) {
    await prisma.marketplaceCategory.upsert({
      where: { name },
      update: {},
      create: { name, isDefault: true }
    });
  }
  console.log('Categories seeded.');

  // 2. Seed Banned Words
  for (const word of DEFAULT_BANNED_WORDS) {
    await prisma.marketplaceBannedWord.upsert({
      where: { word },
      update: {},
      create: { word }
    });
  }
  console.log('Banned words seeded.');

  // 3. Enable marketplace module for all tenants
  const tenants = await prisma.tenant.findMany();
  for (const tenant of tenants) {
    let activeModules = [];
    try {
      activeModules = JSON.parse(tenant.activeModules || '[]');
    } catch (e) {
      activeModules = [];
    }

    if (!activeModules.includes('marketplace')) {
      activeModules.push('marketplace');
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { activeModules: JSON.stringify(activeModules) }
      });
      console.log(`Enabled marketplace for tenant: ${tenant.name}`);
    }

    // Initialize marketplace settings for tenant
    await prisma.marketplaceSettings.upsert({
      where: { tenantId: tenant.id },
      update: {},
      create: {
        tenantId: tenant.id,
        externalVisibilityEnabled: false
      }
    });
  }
  console.log('Tenants updated.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
