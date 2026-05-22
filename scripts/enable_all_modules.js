const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const allModules = [
    "employees",
    "leave",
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
    "tickets",
    "onboarding_settings",
    "onboarding_tracking",
    "projects",
    "visitors",
    "reports"
  ];

  const tenant = await prisma.tenant.findUnique({ where: { slug: 'teknopark' } });
  if (tenant) {
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { activeModules: JSON.stringify(allModules) }
    });
    console.log(`TeknoPark Bilişim için tüm modüller aktif edildi: ${allModules.join(', ')}`);
  } else {
    console.error('TeknoPark Bilişim bulunamadı.');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
