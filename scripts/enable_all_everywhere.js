const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const allModules = [
    "announcements",
    "assets",
    "performance",
    "expense",
    "bank",
    "workflows",
    "leave",
    "reports"
  ];

  const tenants = await prisma.tenant.findMany();
  for (const t of tenants) {
    await prisma.tenant.update({
      where: { id: t.id },
      data: { activeModules: JSON.stringify(allModules) }
    });
    console.log(`${t.name} için tüm modüller aktif edildi.`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
