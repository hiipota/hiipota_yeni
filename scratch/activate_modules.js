const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const allModules = [
    "performance", 
    "performance360", 
    "assets", 
    "announcements", 
    "expense", 
    "bank", 
    "compliance", 
    "workflows", 
    "overtime", 
    "fleet", 
    "recruitment", 
    "onboarding_settings", 
    "onboarding_tracking", 
    "projects"
  ];

  await prisma.tenant.update({
    where: { slug: 'teknopark' },
    data: {
      activeModules: JSON.stringify(allModules)
    }
  });

  console.log('Teknopark için tüm modüller aktif edildi.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
