const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany({
    include: {
      users: { select: { id: true, email: true, role: true } },
      expenses: {
        select: {
          id: true,
          title: true,
          latitude: true,
          longitude: true,
          amount: true
        }
      }
    }
  });

  for (const tenant of tenants) {
    console.log(`Tenant: ${tenant.name} (${tenant.id})`);
    console.log(`  Users:`, tenant.users);
    console.log(`  Total Expenses: ${tenant.expenses.length}`);
    const withCoords = tenant.expenses.filter(e => e.latitude !== null && e.longitude !== null);
    console.log(`  Expenses with Coordinates: ${withCoords.length}`);
    if (withCoords.length > 0) {
      console.log(`  Sample coordinates:`, withCoords.slice(0, 3).map(e => ({ title: e.title, lat: e.latitude, lng: e.longitude })));
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
